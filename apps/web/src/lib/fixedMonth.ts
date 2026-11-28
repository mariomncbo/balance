import { addDays, daysBetween, monthOf, parseDate, shortDate } from "./dates";
import type { Recurring, Transaction } from "./types";

// Resumen de los fijos del mes en curso para la pantalla Movimientos (port de `FixedMonth.swift`).
// «Pagado» sale de los movimientos reales del mes que generó cada fijo (llevan su `recurringId`).

export interface Paid {
  fixed: Recurring;
  amount: number;
  date: string;
}
/** `count`: cobros que quedan este mes (más de uno en los fijos cada N días o semanas). `date` es el próximo. */
export interface Pending {
  fixed: Recurring;
  date: string;
  daysLeft: number;
  count: number;
}
export interface IncomeItem {
  fixed: Recurring;
  received: string | null;
  next: string | null;
}

export interface FixedMonth {
  month: string;
  paid: Paid[];
  pending: Pending[];
  incomes: IncomeItem[];
  /** El próximo pago fijo si este mes ya está todo pagado. */
  nextAfterMonth: Pending | null;
  /** Los demás gastos fijos (ya pagados este mes o que empiezan más adelante), en gris debajo de los pendientes. */
  later: Recurring[];
  paidTotal: number;
  pendingTotal: number;
  monthTotal: number;
  expenseCount: number;
  paidCount: number;
  monthlyIncome: number;
  freeAfterFixed: number | null;
  progress: number;
  isEmpty: boolean;
}

/** Lo que supone un fijo al mes: cada 2 meses → la mitad; semanal → ×52/12; diario → ×365/12. Anual: 0. */
export function monthlyEquivalent(r: Recurring): number {
  const n = Math.max(1, r.frequency.every);
  switch (r.frequency.unit) {
    case "month":
      return Math.round(r.amount / n);
    case "week":
      return Math.round((r.amount * 52) / 12 / n);
    case "day":
      return Math.round((r.amount * 365) / 12 / n);
    default:
      return 0;
  }
}

/** Cobros desde `from` (incluido) hasta fin de mes. Con meses o años es siempre 1. */
function timesLeftInMonth(r: Recurring, from: string): number {
  const every = Math.max(1, r.frequency.every);
  let step: number;
  if (r.frequency.unit === "day") step = every;
  else if (r.frequency.unit === "week") step = 7 * every;
  else return 1;
  let n = 0;
  let d = from;
  while (monthOf(d) === monthOf(from)) {
    n += 1;
    d = addDays(d, step);
  }
  return n;
}

const byDate = (a: string | null, b: string | null) => (a ?? "9").localeCompare(b ?? "9");

export function buildFixedMonth(
  recurring: Recurring[],
  transactions: Transaction[],
  today: string,
): FixedMonth {
  const month = monthOf(today);
  const thisMonth = transactions.filter((t) => monthOf(t.date) === month && t.recurringId);
  const paid: Paid[] = [];
  const pending: Pending[] = [];
  const incomes: IncomeItem[] = [];
  const upcoming: Pending[] = [];

  for (const r of recurring) {
    const posted = thisMonth.filter((t) => t.recurringId === r.id);
    const lastPosted =
      posted
        .map((t) => t.date)
        .sort()
        .at(-1) ?? null;
    if (r.kind === "income") {
      incomes.push({ fixed: r, received: lastPosted, next: r.nextDate });
      continue;
    }
    if (posted.length > 0) {
      paid.push({
        fixed: r,
        amount: posted.reduce((s, t) => s + Math.abs(t.amount), 0),
        date: lastPosted ?? today,
      });
    }
    const next = r.nextDate;
    if (!next || next < today) continue;
    if (r.loan && r.loan.pending <= 0) continue;
    if (next === lastPosted) continue; // el de hoy ya se apuntó (su próxima fecha la da el servidor)
    const item: Pending = {
      fixed: r,
      date: next,
      daysLeft: daysBetween(today, next),
      count: timesLeftInMonth(r, next),
    };
    if (monthOf(next) === month) pending.push(item);
    else upcoming.push(item);
  }

  paid.sort((a, b) => a.date.localeCompare(b.date));
  pending.sort((a, b) => a.date.localeCompare(b.date));
  incomes.sort((a, b) => byDate(a.next, b.next));
  const pendingIds = new Set(pending.map((p) => p.fixed.id));
  const later = recurring
    .filter((r) => r.kind !== "income" && !pendingIds.has(r.id))
    .sort((a, b) => byDate(a.nextDate, b.nextDate));
  const nextAfterMonth =
    pending.length === 0 ? ([...upcoming].sort((a, b) => a.date.localeCompare(b.date))[0] ?? null) : null;

  const paidTotal = paid.reduce((s, p) => s + p.amount, 0);
  const pendingTotal = pending.reduce((s, p) => s + p.fixed.amount * p.count, 0);
  const monthTotal = paidTotal + pendingTotal;
  const paidIds = new Set(paid.map((p) => p.fixed.id));
  const expenseIds = new Set([...paidIds, ...pendingIds]);
  const monthlyIncome = incomes.reduce((s, i) => s + monthlyEquivalent(i.fixed), 0);
  return {
    month,
    paid,
    pending,
    incomes,
    nextAfterMonth,
    later,
    paidTotal,
    pendingTotal,
    monthTotal,
    expenseCount: expenseIds.size,
    paidCount: [...paidIds].filter((id) => !pendingIds.has(id)).length,
    monthlyIncome,
    freeAfterFixed: monthlyIncome > 0 ? monthlyIncome - monthTotal : null,
    progress: monthTotal > 0 ? Math.min(100, Math.round((paidTotal / monthTotal) * 100)) : 0,
    isEmpty: paid.length === 0 && pending.length === 0 && incomes.length === 0 && !nextAfterMonth,
  };
}

/** Texto en gris de un fijo que no toca este mes: "5 dic", o "Terminado" si es un préstamo ya pagado. */
export function laterLabel(r: Recurring): string {
  if (r.loan && r.loan.pending <= 0) return "Terminado";
  return r.nextDate ? shortDate(r.nextDate) : `Día ${r.day}`;
}

/** "Día 1 · cobrada el 1 nov · próxima el 1 dic". */
export function incomeLabel(i: IncomeItem): string {
  return [
    `Día ${i.fixed.day}`,
    i.received ? `cobrada el ${shortDate(i.received)}` : null,
    i.next ? `próxima el ${shortDate(i.next)}` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}

/** «Hoy», «Mañana» o «En 6 días», con el día del mes: «En 6 días · día 24». */
export function whenLabel(p: Pending): string {
  const day = parseDate(p.date).day;
  if (p.daysLeft === 0) return `Hoy · día ${day}`;
  if (p.daysLeft === 1) return `Mañana · día ${day}`;
  return `En ${p.daysLeft} días · día ${day}`;
}
