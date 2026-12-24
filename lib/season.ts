export type Season = "halloween" | "thanksgiving" | "christmas";

// Local date, not UTC.
export function seasonOn(date: Date): Season | null {
  const month = date.getMonth();
  if (month === 9) return "halloween";
  if (month === 10) return "thanksgiving";
  if (month === 11) return "christmas";
  return null;
}
