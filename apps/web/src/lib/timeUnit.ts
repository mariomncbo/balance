import type { TimeUnit } from "./types";

// Plazos libres («número + días / semanas / meses / años»), igual que `TimeUnit` en iOS.
export const TIME_UNITS: TimeUnit[] = ["day", "week", "month", "year"];

/** Máximo que se puede escribir (el mismo que acepta el servidor). */
export const UNIT_MAX: Record<TimeUnit, number> = { day: 3650, week: 520, month: 600, year: 50 };
export const UNIT_LABEL: Record<TimeUnit, string> = {
  day: "Días",
  week: "Semanas",
  month: "Meses",
  year: "Años",
};
const SINGULAR: Record<TimeUnit, string> = { day: "día", week: "semana", month: "mes", year: "año" };
const PLURAL: Record<TimeUnit, string> = { day: "días", week: "semanas", month: "meses", year: "años" };

/** "1 mes", "10 semanas". */
export const formatUnit = (unit: TimeUnit, n: number): string =>
  `${n} ${n === 1 ? SINGULAR[unit] : PLURAL[unit]}`;

/** Valida lo escrito en el campo numérico: devuelve el número o el mensaje de error. */
export function parseDuration(unit: TimeUnit, text: string): { value: number } | { error: string } {
  const t = text.trim();
  const n = /^\d+$/.test(t) ? Number(t) : NaN;
  if (!Number.isInteger(n) || n < 1) return { error: "Escribe un número, por ejemplo 6" };
  if (n > UNIT_MAX[unit]) return { error: `Como mucho ${formatUnit(unit, UNIT_MAX[unit])}` };
  return { value: n };
}

/** "Cada mes", "Cada 2 semanas". */
export const everyLabel = (unit: TimeUnit, n: number): string =>
  n === 1 ? `Cada ${SINGULAR[unit]}` : `Cada ${formatUnit(unit, n)}`;
