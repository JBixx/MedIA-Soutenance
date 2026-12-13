"""
Disponibilité des spécialistes.

Un spécialiste est disponible sur un créneau s'il n'a aucun rendez-vous actif qui le chevauche ET :
- soit le créneau tombe dans ses disponibilités hebdomadaires (jours + heures déclarés),
- soit il a ouvert un « créneau libre » dans son planning qui couvre ce créneau.

Les heures (« HH:MM ») et les jours s'entendent à l'heure de la plateforme (Brazzaville).
"""

from __future__ import annotations

import re
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta, timezone
from typing import Dict, Iterable, List, Optional, Set
from uuid import UUID

from sqlalchemy.orm import Session

from app.modules.consultations.models import Appointment
from app.modules.consultations.service import _minutes, _platform_tz, slot_bounds
from app.modules.doctors.models import Doctor

_INACTIVE = {"cancelled", "completed"}

# Noms de jours acceptés (français complets/abrégés, anglais) -> index lundi=0 … dimanche=6
_DAY_ALIASES = {
    0: ("lundi", "lun", "lu", "monday", "mon"),
    1: ("mardi", "mar", "ma", "tuesday", "tue", "tues"),
    2: ("mercredi", "mer", "me", "wednesday", "wed"),
    3: ("jeudi", "jeu", "je", "thursday", "thu", "thur", "thurs"),
    4: ("vendredi", "ven", "ve", "friday", "fri"),
    5: ("samedi", "sam", "sa", "saturday", "sat"),
    6: ("dimanche", "dim", "di", "sunday", "sun"),
}
_ALIAS_TO_DAY = {alias: day for day, aliases in _DAY_ALIASES.items() for alias in aliases}
_RANGE_SEP = re.compile(r"\s*(?:-|–|—|\bà\b|\ba\b|\bau\b|\bto\b)\s*")


def _strip_accents(value: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", value) if unicodedata.category(c) != "Mn")


def _day_index(token: str) -> Optional[int]:
    token = _strip_accents(token.strip().lower()).rstrip(".")
    if not token:
        return None
    if token in _ALIAS_TO_DAY:
        return _ALIAS_TO_DAY[token]
    # « lundis », « Lundi matin »… : on reconnaît le début du mot.
    for alias, day in sorted(_ALIAS_TO_DAY.items(), key=lambda item: -len(item[0])):
        if len(alias) >= 3 and token.startswith(alias):
            return day
    return None


def parse_available_days(raw: Optional[str]) -> Optional[Set[int]]:
    """« Lundi - Vendredi », « lun,mar,mer », « Lundi, Mercredi et Vendredi », « Mon-Fri »…
    Retourne l'ensemble des jours (lundi=0), ou None si rien n'est déclaré (= tous les jours)."""
    if not raw or not raw.strip():
        return None
    days: Set[int] = set()
    normalized = _strip_accents(raw.lower())
    for chunk in re.split(r"[,;/|]|\bet\b|\band\b", normalized):
        chunk = chunk.strip()
        if not chunk:
            continue
        bounds = [part for part in _RANGE_SEP.split(chunk) if part.strip()]
        if len(bounds) == 2:
            start, end = _day_index(bounds[0]), _day_index(bounds[1])
            if start is not None and end is not None:
                day = start
                while True:
                    days.add(day)
                    if day == end:
                        break
                    day = (day + 1) % 7
                continue
        for word in chunk.split():
            index = _day_index(word)
            if index is not None:
                days.add(index)
    return days or None


@dataclass
class Slot:
    start: datetime  # instant de début (UTC)
    end: datetime
    start_time: str  # « HH:MM », heure locale
    end_time: str


def make_slot(start: datetime, start_time: str, end_time: str) -> Slot:
    begin, end = slot_bounds(start, start_time, end_time)
    return Slot(begin, end, start_time, end_time)


class AvailabilityIndex:
    """Charge en une requête les rendez-vous des spécialistes sur une période, puis répond
    en mémoire (pas de requête par créneau testé)."""

    def __init__(self, db: Session, doctors: Iterable[Doctor], window_start: datetime, window_end: datetime):
        self.doctors = list(doctors)
        ids = [d.id for d in self.doctors]
        self.busy: Dict[UUID, List[tuple]] = {doctor_id: [] for doctor_id in ids}
        self.open_slots: Dict[UUID, List[tuple]] = {doctor_id: [] for doctor_id in ids}
        if not ids:
            return
        rows = (
            db.query(Appointment)
            .filter(
                Appointment.doctor_id.in_(ids),
                Appointment.date >= window_start - timedelta(days=1),
                Appointment.date <= window_end + timedelta(days=1),
            )
            .all()
        )
        for appointment in rows:
            if appointment.status in _INACTIVE:
                continue
            bounds = slot_bounds(appointment.date, appointment.start_time, appointment.end_time)
            if (appointment.type or "") == "availability":
                self.open_slots[appointment.doctor_id].append(bounds)
            else:
                self.busy[appointment.doctor_id].append(bounds)

    def is_busy(self, doctor: Doctor, slot: Slot, exclude: Optional[UUID] = None) -> bool:
        return any(slot.start < end and begin < slot.end for begin, end in self.busy.get(doctor.id, []))

    def has_open_slot(self, doctor: Doctor, slot: Slot) -> bool:
        return any(begin <= slot.start and slot.end <= end for begin, end in self.open_slots.get(doctor.id, []))

    @staticmethod
    def in_weekly_hours(doctor: Doctor, slot: Slot) -> bool:
        days = parse_available_days(doctor.available_days)
        local = slot.start.astimezone(_platform_tz())
        if days is not None and local.weekday() not in days:
            return False
        open_at, close_at = _minutes(doctor.start_time), _minutes(doctor.end_time)
        begin, end = _minutes(slot.start_time), _minutes(slot.end_time)
        if None in (open_at, close_at, begin, end):
            return True
        return open_at <= begin and end <= close_at

    def status(self, doctor: Doctor, slot: Slot) -> str:
        """« available », « busy » (rendez-vous qui chevauche) ou « off » (hors disponibilités)."""
        if self.is_busy(doctor, slot):
            return "busy"
        if self.in_weekly_hours(doctor, slot) or self.has_open_slot(doctor, slot):
            return "available"
        return "off"

    def available_doctors(self, slot: Slot) -> List[Doctor]:
        return [d for d in self.doctors if self.status(d, slot) == "available"]


def _local_slot(day: date, minutes: int, duration: int) -> Slot:
    tz = _platform_tz()
    local_start = datetime.combine(day, time(minutes // 60, minutes % 60), tzinfo=tz)
    local_end = local_start + timedelta(minutes=duration)
    return Slot(
        start=local_start.astimezone(timezone.utc),
        end=local_end.astimezone(timezone.utc),
        start_time=local_start.strftime("%H:%M"),
        end_time=local_end.strftime("%H:%M"),
    )


def suggest_slots(
    db: Session,
    doctors: List[Doctor],
    around: datetime,
    duration_minutes: int,
    limit: int = 6,
    days_ahead: int = 7,
    step_minutes: int = 30,
) -> List[dict]:
    """Prochains créneaux (à partir de `around`) où au moins un des `doctors` est disponible."""
    if not doctors:
        return []
    tz = _platform_tz()
    now = datetime.now(timezone.utc) + timedelta(minutes=15)
    start_point = max(around if around.tzinfo else around.replace(tzinfo=timezone.utc), now)
    first_day = start_point.astimezone(tz).date()
    index = AvailabilityIndex(db, doctors, start_point, start_point + timedelta(days=days_ahead + 1))

    # Au plus un créneau le matin et un l'après-midi par jour : des propositions variées.
    suggestions: List[dict] = []
    for offset in range(days_ahead + 1):
        day = first_day + timedelta(days=offset)
        taken_half_days: Set[str] = set()
        for minutes in range(7 * 60, 21 * 60 - duration_minutes + 1, step_minutes):
            half_day = "am" if minutes < 13 * 60 else "pm"
            if half_day in taken_half_days:
                continue
            slot = _local_slot(day, minutes, duration_minutes)
            if slot.start < start_point:
                continue
            free = index.available_doctors(slot)
            if not free:
                continue
            taken_half_days.add(half_day)
            suggestions.append(
                {
                    "date": slot.start.isoformat(),
                    "local_date": day.isoformat(),
                    "start_time": slot.start_time,
                    "end_time": slot.end_time,
                    "specialists": [{"id": str(d.id), "name": f"Dr. {d.first_name} {d.last_name}"} for d in free[:3]],
                    "available_count": len(free),
                }
            )
            if len(suggestions) >= limit:
                return suggestions
    return suggestions
