// Prochains créneaux sur les jours et l'heure qui marchent le mieux chez la personne (voir lib/coach.js : coach.slots).
// slots : { days: [1..7, 1 = lundi], time: "HH:MM" | null } ; fallbackTime : heure habituelle du profil. Fonction pure.
export function nextBestSlots(slots, { fallbackTime = "09:00", from = new Date(), count = 1, skip = [] } = {}) {
  const days = (slots?.days ?? []).filter((d) => Number.isInteger(d) && d >= 1 && d <= 7);
  if (!days.length) return [];
  const [h, m] = String(slots.time ?? fallbackTime ?? "09:00").split(":").map(Number);
  const skipped = new Set(skip.filter(Boolean).map((d) => new Date(d).getTime()));
  const out = [];
  const cursor = new Date(from);
  for (let i = 0; out.length < count && i < 120; i++) {
    const isoDay = ((cursor.getDay() + 6) % 7) + 1;
    const candidate = new Date(cursor);
    candidate.setHours(h || 9, m || 0, 0, 0);
    if (days.includes(isoDay) && candidate > from && !skipped.has(candidate.getTime())) out.push(candidate);
    cursor.setDate(cursor.getDate() + 1);
  }
  return out;
}
