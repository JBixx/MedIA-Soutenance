/** Identifiants de jours utilisés par l'interface (lundi -> dimanche). */
export const WEEKDAY_IDS = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim'] as const;

const ALIASES: Record<string, number> = {};
[
  ['lundi', 'lun', 'monday', 'mon'],
  ['mardi', 'mar', 'tuesday', 'tue'],
  ['mercredi', 'mer', 'wednesday', 'wed'],
  ['jeudi', 'jeu', 'thursday', 'thu'],
  ['vendredi', 'ven', 'friday', 'fri'],
  ['samedi', 'sam', 'saturday', 'sat'],
  ['dimanche', 'dim', 'sunday', 'sun'],
].forEach((names, index) => names.forEach((name) => (ALIASES[name] = index)));

function normalize(value: string) {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

function dayIndex(token: string): number | null {
  const word = normalize(token).replace(/\.$/, '');
  if (word in ALIASES) return ALIASES[word];
  const match = Object.keys(ALIASES)
    .filter((alias) => alias.length >= 3 && word.startsWith(alias))
    .sort((a, b) => b.length - a.length)[0];
  return match ? ALIASES[match] : null;
}

/**
 * Lit les disponibilités saisies sous toutes leurs formes :
 * « Lundi - Vendredi », « lun,mar,mer », « Lundi, Mercredi et Vendredi », « Mon-Fri »…
 * Même logique que le serveur (app/modules/consultations/availability.py).
 */
export function parseAvailableDays(raw?: string | null): string[] {
  if (!raw?.trim()) return [];
  const days = new Set<number>();
  normalize(raw)
    .split(/[,;/|]|\bet\b|\band\b/)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .forEach((chunk) => {
      const bounds = chunk.split(/\s*(?:-|–|—|\ba\b|\bau\b|\bto\b)\s*/).filter((part) => part.trim());
      if (bounds.length === 2) {
        const start = dayIndex(bounds[0]);
        const end = dayIndex(bounds[1]);
        if (start !== null && end !== null) {
          for (let day = start; ; day = (day + 1) % 7) {
            days.add(day);
            if (day === end) break;
          }
          return;
        }
      }
      chunk.split(/\s+/).forEach((word) => {
        const index = dayIndex(word);
        if (index !== null) days.add(index);
      });
    });
  return [...days].sort((a, b) => a - b).map((index) => WEEKDAY_IDS[index]);
}
