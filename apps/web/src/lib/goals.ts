import { shortDate } from "./dates";
import { formatEuro } from "./money";
import type { GoalPlan } from "./types";

/** "120 € antes del 5 dic" o "77 €/mes". */
export const amountText = (g: Pick<GoalPlan, "monthly" | "short" | "deadline">): string =>
  g.short
    ? `${formatEuro(g.monthly, { round: true })} antes del ${shortDate(g.deadline)}`
    : `${formatEuro(g.monthly, { round: true })}/mes`;

const SPELLED = ["", "una", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve"];
export const spelled = (n: number): string => SPELLED[n] || String(n);

/** Importe sin decimales cuando son céntimos redondos («550 €» o «27,50 €»). */
export const euroRound = (c: number): string => formatEuro(c, { round: c % 100 === 0 });
