// Datos de ejemplo para depurar y comparar la interfaz con iOS sin red ni cuenta. Equivale al argumento
// `-fixtures` de la app iOS (apps/ios/balance/balance/Core/Fixtures.swift) y usa los mismos datos.
// Solo existe en desarrollo: `import.meta.env.DEV` vale false al compilar y todo este módulo se descarta.
// Se activa abriendo la app con `?fixtures` (`?fixtures=empty` para ver los estados vacíos, `?fixtures=locked` para ver el desbloqueo).

import type { Profile } from "./useProfile";

function readMode(): "off" | "on" | "empty" | "locked" {
  if (!import.meta.env.DEV) return "off";
  try {
    const q = new URLSearchParams(location.search).get("fixtures");
    if (q !== null) sessionStorage.setItem("balance.fixtures", q === "empty" || q === "locked" ? q : "on");
    const v = sessionStorage.getItem("balance.fixtures");
    return v === "empty" || v === "locked" ? v : v === "on" ? "on" : "off";
  } catch {
    return "off";
  }
}

const mode = readMode();
export const fixturesOn = mode !== "off";
const empty = mode === "empty";
/** `?fixtures=locked`: arranca con el código puesto, para ver la pantalla de desbloqueo. */
export const fixturesLocked = mode === "locked";

export const fixtureProfile: Profile = { name: "Mario", username: "mario", email: "mario@correo.com" };

const today = "2026-11-24";

const tx = [
  {
    id: "t2",
    accountId: "a1",
    amount: -1299,
    concept: "Netflix",
    category: "suscripciones",
    date: "2026-11-24",
    source: "fijo",
  },
  {
    id: "t1",
    accountId: "a1",
    amount: -4890,
    concept: "Mercadona",
    category: "comida",
    date: "2026-11-24",
    source: "atajo",
  },
  {
    id: "t7",
    accountId: "a2",
    amount: 5000,
    concept: "Aportación a PS5",
    category: "otros",
    date: "2026-11-20",
    source: "manual",
    transfer: { id: "tr-c1", goalId: "g1", contributionId: "c1" },
  },
  {
    id: "t6",
    accountId: "a1",
    amount: -5000,
    concept: "Aportación a PS5",
    category: "otros",
    date: "2026-11-20",
    source: "manual",
    transfer: { id: "tr-c1", goalId: "g1", contributionId: "c1" },
  },
  {
    id: "t3",
    accountId: "a1",
    amount: -5500,
    concept: "Gasolina",
    category: "transporte",
    date: "2026-11-20",
    source: "manual",
  },
  {
    id: "t5",
    accountId: "a2",
    amount: -70299,
    concept: "Hipoteca",
    category: "hogar",
    date: "2026-11-05",
    source: "fijo",
    note: "Cuota de noviembre",
    recurringId: "r3",
  },
  {
    id: "t4",
    accountId: "a1",
    amount: 185000,
    concept: "Nómina",
    category: "ingresos",
    date: "2026-11-01",
    source: "fijo",
    recurringId: "r2",
  },
];

const summary = {
  month: "2026-11",
  income: 185000,
  expense: 124060,
  saved: 60940,
  savedShare: 33,
  pending: 1299,
  byCategory: [
    { category: "hogar", label: "Hogar", amount: 70299, share: 57 },
    { category: "comida", label: "Comida", amount: 31245, share: 25 },
    { category: "transporte", label: "Transporte", amount: 12800, share: 10 },
    { category: "ocio", label: "Ocio", amount: 9716, share: 8 },
  ],
  previousExpense: 133690,
  vsPrevious: 9630,
};

const contributions: { id: string; date: string; amount: number }[] = [
  { id: "c1", date: "2026-11-20", amount: 5000 },
];
let nextContribution = 2;

function goal() {
  const saved = 27000 + contributions.reduce((s, c) => s + c.amount, 0);
  const remaining = Math.max(0, 55000 - saved);
  const monthly = Math.ceil(remaining / 3 / 100) * 100;
  const progress = Math.min(100, Math.round((saved / 55000) * 100));
  return {
    id: "g1",
    name: "PS5",
    target: 55000,
    saved,
    remaining,
    months: 3,
    monthly,
    deadline: "2027-02",
    progress,
    behind: false,
    done: remaining === 0,
    accountId: "a2",
    contributions: [...contributions].reverse().map((c) => ({ ...c, transferId: `tr-${c.id}` })),
  };
}

const balances = {
  total: 1248035,
  accounts: [
    { id: "a1", name: "BBVA", type: "banco", balance: 757401, openingBalance: 750000, share: 61 },
    { id: "a2", name: "Cuenta naranja", type: "ahorro", balance: 489434, openingBalance: 489434, share: 39 },
    { id: "a3", name: "Efectivo", type: "efectivo", balance: 12000, openingBalance: 12000, share: 0 },
  ],
};

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function shiftMonth(ym: string, n: number): string {
  const [y = 0, m = 1] = ym.split("-").map(Number);
  const t = y * 12 + (m - 1) + n;
  return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, "0")}`;
}

type Params = Record<string, unknown>;

/** Respuesta de ejemplo de una acción de la API (el contenido de `data`). */
export function fixtureData(action: string, params: Params): unknown {
  switch (action) {
    case "home":
      return empty
        ? {
            today,
            balances: { total: 0, accounts: [] },
            month: summary,
            lastDays: { days: [], total: 0 },
            nextPayment: null,
            topGoal: null,
            latest: [],
          }
        : {
            today,
            balances,
            month: summary,
            lastDays: {
              days: [
                { date: "2026-11-18", expense: 0 },
                { date: "2026-11-19", expense: 1250 },
                { date: "2026-11-20", expense: 5500 },
                { date: "2026-11-21", expense: 2300 },
                { date: "2026-11-22", expense: 0 },
                { date: "2026-11-23", expense: 8120 },
                { date: "2026-11-24", expense: 6189 },
              ],
              total: 23359,
            },
            nextPayment: { id: "r4", concept: "Luz", amount: 5800, date: "2026-11-28" },
            topGoal: goal(),
            latest: [tx[0], tx[1], tx[2], tx[6]],
          };
    case "accounts.list":
      return balances;
    case "transactions.list":
      return { items: tx, summary };
    case "transactions.get":
      return tx.find((t) => t.id === params.id) ?? tx[0];
    case "recurring.list":
      return [
        {
          id: "r1",
          kind: "expense",
          amount: 1299,
          concept: "Netflix",
          category: "suscripciones",
          accountId: "a1",
          day: 29,
          frequency: { unit: "month", every: 1 },
          startDate: "2026-01-29",
          loan: null,
          nextDate: "2026-11-29",
          progress: null,
        },
        {
          id: "r5",
          kind: "expense",
          amount: 1500,
          concept: "Pádel",
          category: "ocio",
          accountId: "a1",
          day: 6,
          frequency: { unit: "week", every: 1 },
          startDate: "2026-11-06",
          loan: null,
          nextDate: "2026-11-27",
          progress: null,
        },
        {
          id: "r4",
          kind: "expense",
          amount: 5800,
          concept: "Luz",
          category: "hogar",
          accountId: "a1",
          day: 28,
          frequency: { unit: "month", every: 1 },
          startDate: "2026-01-28",
          loan: null,
          nextDate: "2026-11-28",
          progress: null,
        },
        {
          id: "r2",
          kind: "income",
          amount: 185000,
          concept: "Nómina",
          category: "ingresos",
          accountId: "a1",
          day: 1,
          frequency: { unit: "month", every: 1 },
          startDate: "2026-01-01",
          loan: null,
          nextDate: "2026-12-01",
          progress: null,
        },
        {
          id: "r3",
          kind: "loan",
          amount: 64000,
          concept: "Hipoteca",
          category: "hogar",
          accountId: "a1",
          day: 5,
          frequency: { unit: "month", every: 1 },
          startDate: "2016-06-05",
          loan: { pending: 9840000, endMonth: "2041-06", principal: 15870968 },
          nextDate: "2026-12-05",
          progress: 38,
        },
      ];
    case "goals.list": {
      if (empty) return { goals: [], monthlyTotal: 0, saved: 0, target: 0 };
      const g1 = goal();
      return {
        goals: [
          g1,
          {
            id: "g2",
            name: "Viaje a Japón",
            target: 300000,
            saved: 90000,
            remaining: 210000,
            months: 4,
            monthly: 52500,
            deadline: "2027-03",
            progress: 30,
            behind: true,
            done: false,
            accountId: null,
            contributions: [],
          },
          {
            id: "g3",
            name: "Fondo de emergencia",
            target: 600000,
            saved: 210000,
            remaining: 390000,
            months: 39,
            monthly: 10000,
            deadline: "2030-03",
            progress: 35,
            behind: false,
            done: false,
            accountId: null,
            contributions: [],
          },
        ],
        monthlyTotal: 70200,
        saved: g1.saved + 90000 + 210000,
        target: 955000,
      };
    }
    case "goals.contribute": {
      const amount = Number(params.amount ?? 0);
      if (amount > 0) contributions.push({ id: `c${nextContribution++}`, date: today, amount });
      return {};
    }
    case "goals.uncontribute": {
      const i = contributions.findIndex((c) => c.id === params.contributionId);
      if (i >= 0) contributions.splice(i, 1);
      return {};
    }
    case "goals.preview": {
      const t = Number(params.target ?? 0);
      const s = Number(params.saved ?? 0);
      const n = Math.max(1, Number(params.durationAmount ?? params.months ?? 1));
      const unit = String(params.durationUnit ?? "month");
      let deadline: string;
      let months: number;
      if (unit === "day") [deadline, months] = [addDays(today, n), Math.floor(n / 31)];
      else if (unit === "week") [deadline, months] = [addDays(today, 7 * n), Math.floor((7 * n) / 31)];
      else if (unit === "year") [deadline, months] = [`${shiftMonth("2026-11", 12 * n)}-24`, 12 * n];
      else [deadline, months] = [`${shiftMonth("2026-11", n)}-24`, n];
      const monthly = Math.ceil(Math.max(0, t - s) / Math.max(1, months) / 100) * 100;
      return { deadline, monthly, short: months < 1 };
    }
    case "shortcut.status":
      return empty
        ? { active: false, hint: null, createdAt: null, lastUsedAt: null, accountId: null }
        : {
            active: true,
            hint: "3f9a",
            createdAt: "2026-11-20T10:00:00.000Z",
            lastUsedAt: "2026-11-24T09:12:00.000Z",
            accountId: null,
          };
    case "shortcut.create":
      return { token: "bal_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx3f9a", hint: "3f9a" };
    case "parse.movement":
      return {
        proposal: {
          accountId: "a1",
          amount: -4530,
          concept: "Gasolinera Shell",
          category: "transporte",
          date: today,
        },
        via: "ai",
        remaining: 39,
      };
    case "scan.receipt":
      return {
        proposal: { accountId: "a1", amount: -2345, concept: "Mercadona", category: "comida", date: today },
        remaining: 19,
      };
    case "chat.ask": {
      const text = String(params.text ?? "").toLowerCase();
      if (params.chip !== undefined || text.includes("gast"))
        return { kind: "answer", text: "Este mes has gastado 141,89 € (4 movimientos)." };
      if (text.includes("€") || text.includes("euro"))
        return {
          kind: "action",
          action: "movement",
          text: "¿Apunto un gasto de 12 € en «Mercadona» (comida, hoy) en BBVA?",
          proposal: { accountId: "a1", amount: -1200, concept: "Mercadona", category: "comida", date: today },
        };
      if (text.includes("atajo"))
        return {
          kind: "answer",
          text: "Para que cada pago con Wallet se apunte solo, sigue la guía del Atajo de iPhone. Te la abro.",
          route: "shortcut",
        };
      if (text.includes("chiste") || text.includes("capital"))
        return {
          kind: "answer",
          text: "Solo puedo ayudarte con tu dinero y con Balance: gastos, ingresos, saldo, metas, pagos fijos o cómo usar la app. Pregúntame algo de eso.",
          offTopic: true,
        };
      return {
        kind: "answer",
        text: "(Ejemplo de respuesta de la IA) Llevas 120 € en ocio este mes: si lo bajas a 80 €, llegarías antes a tu meta PS5.",
        ai: true,
        remaining: 29,
      };
    }
    case "report.month":
      return { summary, goals: { goals: [goal()], monthlyTotal: 7700, saved: 32000, target: 55000 } };
    default:
      return {};
  }
}
