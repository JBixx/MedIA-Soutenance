"""
Mise en page e-mail de l'ordonnance (HTML à styles en ligne, compatible clients mail)
+ version texte. Toutes les valeurs saisies sont échappées.
"""

from html import escape

from app.modules.prescriptions.schemas import PrescriptionResponse

GENDER = {"F": "Femme", "M": "Homme"}


def _e(value) -> str:
    return escape(str(value)) if value not in (None, "") else ""


def render_html(p: PrescriptionResponse) -> str:
    date = p.created_at.strftime("%d/%m/%Y")
    prescriber = p.prescriber
    items_html = "".join(
        f"""
        <tr>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb;vertical-align:top;width:28px;color:#1d4ed8;font-weight:700">{index}.</td>
          <td style="padding:10px 0;border-bottom:1px solid #e5e7eb">
            <div style="font-weight:700;color:#0f172a">{_e(item.medication)}{(' — ' + _e(item.dosage)) if item.dosage else ''}</div>
            <div style="color:#334155;margin-top:2px">{_e(item.posology)}{(' · pendant ' + _e(item.duration)) if item.duration else ''}</div>
            {f'<div style="color:#64748b;font-style:italic;margin-top:2px">{_e(item.instructions)}</div>' if item.instructions else ''}
          </td>
        </tr>"""
        for index, item in enumerate(p.items, start=1)
    )
    patient_lines = "<br>".join(
        filter(
            None,
            [
                f"<strong>{_e(p.patient_name)}</strong>",
                f"{p.patient_age} ans" if p.patient_age is not None else "",
                GENDER.get(p.patient_gender or "", ""),
                f"Poids : {_e(p.patient_weight)}" if p.patient_weight else "",
            ],
        )
    )
    ald = "☒" if p.is_long_term_condition else "☐"
    return f"""<!doctype html>
<html lang="fr"><body style="margin:0;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;color:#0f172a">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:24px 0">
<tr><td align="center">
<table role="presentation" width="640" cellpadding="0" cellspacing="0" style="max-width:640px;background:#ffffff;border:1px solid #cbd5e1">
  <tr><td style="padding:28px 32px 8px">
    <table role="presentation" width="100%"><tr>
      <td style="vertical-align:top;font-size:13px;line-height:1.5">
        <div style="font-size:30px;line-height:1;color:#1d4ed8">⚕</div>
        <div style="font-size:18px;font-weight:700;margin-top:6px">{_e(prescriber.name)}</div>
        <div>{_e(prescriber.specialty) or 'Médecin spécialiste'}</div>
        {f'<div>N° d’ordre : {_e(prescriber.license_number)}</div>' if prescriber.license_number else ''}
        {f'<div>{_e(prescriber.address)}</div>' if prescriber.address else ''}
        {f'<div>Téléphone : {_e(prescriber.phone)}</div>' if prescriber.phone else ''}
        <div style="margin-top:10px;color:#475569">Téléconsultation MedIA Care{(' · ' + _e(p.facility)) if p.facility else ''}</div>
      </td>
      <td style="vertical-align:top;width:230px">
        <div style="border:1.5px solid #0f172a;min-height:110px;padding:8px 12px;font-size:13px;line-height:1.5">
          <div style="text-align:center;color:#1d4ed8;text-decoration:underline;margin-bottom:6px">Coordonnées patient</div>
          {patient_lines}
        </div>
      </td>
    </tr></table>
  </td></tr>
  <tr><td style="padding:10px 32px 0;font-size:12px">{ald} Prescription relative au traitement de l’Affection de Longue Durée</td></tr>
  <tr><td style="padding:18px 32px 0">
    <div style="text-align:center;font-size:20px;letter-spacing:4px;font-weight:700;color:#0f172a">ORDONNANCE</div>
    <div style="text-align:right;font-size:13px;color:#475569;margin-top:6px">Le {date}</div>
  </td></tr>
  <tr><td style="padding:6px 32px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="font-size:14px">{items_html}</table>
  </td></tr>
  {f'<tr><td style="padding:16px 32px 0;font-size:13px;color:#334155"><strong>Recommandations :</strong><br>{_e(p.recommendations).replace(chr(10), "<br>")}</td></tr>' if p.recommendations else ''}
  {f'<tr><td style="padding:12px 32px 0;font-size:13px;color:#334155">À renouveler {p.renewals} fois.</td></tr>' if p.renewals else ''}
  <tr><td style="padding:40px 32px 24px">
    <table role="presentation" width="100%"><tr>
      <td style="font-size:12px;color:#334155;vertical-align:bottom">Établissement informé ☒ par messagerie MedIA Care<br>Réf. {_e(p.reference)}</td>
      <td style="text-align:right;vertical-align:bottom;font-size:12px;color:#334155">Date et signature<br>
        <span style="font-family:'Brush Script MT',cursive;font-size:22px;color:#1d4ed8">{_e(prescriber.name)}</span><br>
        <span style="font-size:11px;color:#64748b">Signature électronique · {date}</span></td>
    </tr></table>
  </td></tr>
</table>
<p style="max-width:640px;font-size:11px;color:#64748b;text-align:center;margin:14px auto 0">
  Ordonnance émise à l’issue d’une téléconsultation sur MedIA Care. En cas d’urgence, contactez immédiatement votre centre de santé.
</p>
</td></tr></table></body></html>"""


def render_text(p: PrescriptionResponse) -> str:
    lines = [
        f"ORDONNANCE {p.reference} — {p.created_at.strftime('%d/%m/%Y')}",
        f"Prescripteur : {p.prescriber.name} ({p.prescriber.specialty or 'Médecin spécialiste'})",
        f"Patient : {p.patient_name}",
        "",
    ]
    for index, item in enumerate(p.items, start=1):
        detail = " · ".join(filter(None, [item.dosage, item.posology, f"pendant {item.duration}" if item.duration else None, item.instructions]))
        lines.append(f"{index}. {item.medication}{' — ' + detail if detail else ''}")
    if p.recommendations:
        lines += ["", f"Recommandations : {p.recommendations}"]
    if p.renewals:
        lines.append(f"À renouveler {p.renewals} fois.")
    return "\n".join(lines)
