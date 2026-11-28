import type { Category, Source } from "./types";

/** Movimiento ya relleno (leído de un ticket o entendido de una frase). `amount` va en céntimos y positivo. */
export interface MovementDraft {
  accountId: string;
  amount: number;
  concept: string;
  category: Category;
  date: string;
  income: boolean;
  source: Source;
}

/** Propuesta que devuelve el servidor (`scan.receipt`, `parse.movement`): importe con signo, negativo = gasto. */
export interface MovementProposal {
  accountId: string;
  amount: number;
  concept: string;
  category: string;
  date: string;
}

const CATEGORIES: Category[] = [
  "comida",
  "hogar",
  "transporte",
  "ocio",
  "salud",
  "compras",
  "suscripciones",
  "ingresos",
  "otros",
];

export function draftFromProposal(p: MovementProposal, source: Source): MovementDraft {
  return {
    accountId: p.accountId,
    amount: Math.abs(p.amount),
    concept: p.concept,
    category: CATEGORIES.includes(p.category as Category) ? (p.category as Category) : "otros",
    date: p.date,
    income: p.amount > 0,
    source,
  };
}
