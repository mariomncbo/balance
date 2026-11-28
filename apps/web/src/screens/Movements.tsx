import { useState } from "react";
import { EmptyState, ErrorState, LoadingTiles } from "../components/States";
import { FixedRow } from "../components/FixedRow";
import { Icon } from "../components/Icon";
import { LargeTitle } from "../components/LargeTitle";
import { TransactionRow } from "../components/TransactionRow";
import { CATEGORY_LABEL } from "../lib/categories";
import { dayLabel, groupByDay, monthName, shortDate, todayMadrid } from "../lib/dates";
import { buildFixedMonth, incomeLabel, laterLabel, whenLabel, type FixedMonth } from "../lib/fixedMonth";
import { formatEuro } from "../lib/money";
import type { Category, MonthSummary, Recurring, Transaction } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useDebounced } from "../lib/useDebounced";
import { useSheet } from "../state/SheetContext";

type Period = "day" | "week" | "month";
const PERIODS: { id: Period; label: string }[] = [
  { id: "day", label: "Día" },
  { id: "week", label: "Sem." },
  { id: "month", label: "Mes" },
];
type TxList = { items: Transaction[]; summary: MonthSummary };

const roundIf = (c: number) => c % 100 === 0;

/** Ficha azul: cuánto llevas pagado de los gastos fijos del mes. */
function FixedHero({ fm }: { fm: FixedMonth }) {
  return (
    <div className="b-tile b-tile--accent fixed-hero">
      <div className="row-between" style={{ alignItems: "baseline" }}>
        <span className="b-eyebrow">Gastos fijos de {monthName(fm.month).toLowerCase()}</span>
        {fm.expenseCount > 0 && (
          <span className="footnote" style={{ fontWeight: 700 }}>
            {fm.paidCount} de {fm.expenseCount} pagados
          </span>
        )}
      </div>
      {fm.expenseCount > 0 && (
        <>
          <div className="fixed-hero__amount">
            <span className="b-big">{formatEuro(fm.paidTotal)}</span>
            <span className="subhead">de {formatEuro(fm.monthTotal)} al mes</span>
          </div>
          <div className="fixed-hero__bar" aria-hidden="true">
            <span style={{ width: `${fm.progress}%` }} />
          </div>
        </>
      )}
      <div className="row-between footnote fixed-hero__foot">
        <span>
          {fm.pending.length > 0
            ? `Quedan ${formatEuro(fm.pendingTotal)} por pagar`
            : fm.nextAfterMonth
              ? `Todo pagado. Próximo: ${fm.nextAfterMonth.fixed.concept}, el ${shortDate(fm.nextAfterMonth.date)}`
              : ""}
        </span>
        {fm.freeAfterFixed !== null && (
          <span>Libre tras fijos: {formatEuro(fm.freeAfterFixed, { round: true })}</span>
        )}
      </div>
    </div>
  );
}

function FixedSection({ fixed, month, today }: { fixed: Recurring[]; month: Transaction[]; today: string }) {
  const { open } = useSheet();
  const fm = buildFixedMonth(fixed, month, today);
  if (fm.isEmpty) {
    return (
      <div className="b-tile b-tile--soft" style={{ padding: 18, gap: 10 }}>
        <span className="b-eyebrow" style={{ color: "var(--accent-text)" }}>
          Gastos fijos
        </span>
        <p className="subhead" style={{ margin: 0 }}>
          Tu sueldo, el alquiler, las suscripciones… Añádelos y se apuntarán solos cada mes.
        </p>
        <button
          type="button"
          className="b-btn b-btn--primary"
          style={{ alignSelf: "flex-start" }}
          onClick={() => open({ kind: "recurring" })}
        >
          Añadir fijo
        </button>
      </div>
    );
  }
  return (
    <>
      {(fm.expenseCount > 0 || fm.nextAfterMonth) && <FixedHero fm={fm} />}
      <section className="stack" style={{ gap: 8 }} aria-labelledby="pagos-fijos">
        <div className="row-between">
          <h2 className="b-eyebrow sec-title" id="pagos-fijos">
            Pagos fijos
          </h2>
          <button type="button" className="link-btn" onClick={() => open({ kind: "recurring" })}>
            + Añadir fijo
          </button>
        </div>
        {(fm.pending.length > 0 || fm.later.length > 0) && (
          <ul className="b-list">
            {fm.pending.map((p) => (
              <li key={p.fixed.id}>
                <FixedRow
                  r={p.fixed}
                  subtitle={whenLabel(p)}
                  highlight
                  onOpen={() => open({ kind: "recurring", id: p.fixed.id })}
                />
              </li>
            ))}
            {fm.later.map((r) => (
              <li key={r.id}>
                <FixedRow
                  r={r}
                  subtitle={laterLabel(r)}
                  onOpen={() => open({ kind: "recurring", id: r.id })}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
      {fm.incomes.length > 0 && (
        <section className="stack" style={{ gap: 8 }} aria-labelledby="ingresos-fijos">
          <div className="row-between">
            <h2 className="b-eyebrow sec-title" id="ingresos-fijos">
              Ingresos fijos
            </h2>
            {fm.monthlyIncome > 0 && (
              <span className="footnote b-num" style={{ color: "var(--income)", fontWeight: 700 }}>
                {formatEuro(fm.monthlyIncome, { signed: true, round: roundIf(fm.monthlyIncome) })}/mes
              </span>
            )}
          </div>
          <ul className="b-list">
            {fm.incomes.map((i) => (
              <li key={i.fixed.id}>
                <FixedRow
                  r={i.fixed}
                  subtitle={incomeLabel(i)}
                  onOpen={() => open({ kind: "recurring", id: i.fixed.id })}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

/** Fila de fichas pequeñas: lo gastado y las categorías principales (pulsar una filtra la lista). */
function Summary({
  s,
  category,
  onCategory,
}: {
  s: MonthSummary;
  category: Category | null;
  onCategory: (c: Category | null) => void;
}) {
  return (
    <div className="mini-tiles">
      <div className="mini-tile">
        <span className="footnote">Gastado</span>
        <span className="b-money" style={{ fontSize: 15 }}>
          {formatEuro(-s.expense)}
        </span>
      </div>
      {s.byCategory.map((c) => (
        <button
          key={c.category}
          type="button"
          className={`mini-tile${category === c.category ? " is-selected" : ""}`}
          aria-pressed={category === c.category}
          aria-label={`Filtrar por ${c.label}: ${formatEuro(-c.amount)}, ${c.share} %`}
          onClick={() => onCategory(category === c.category ? null : c.category)}
        >
          <span className="footnote">
            {c.label} · {c.share} %
          </span>
          <span className="b-money" style={{ fontSize: 15 }}>
            {formatEuro(-c.amount)}
          </span>
        </button>
      ))}
    </div>
  );
}

export default function Movements() {
  const today = todayMadrid();
  const [period, setPeriod] = useState<Period>("month");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | null>(null);
  const q = useDebounced(query.trim());
  const list = useApi<TxList>("transactions.list", {
    period,
    ...(q ? { query: q } : {}),
    ...(category ? { category } : {}),
  });
  const fixed = useApi<Recurring[]>("recurring.list");
  // El mes entero sin filtros: de aquí sale qué fijos ya se han pagado.
  const month = useApi<TxList>("transactions.list", { period: "month" });
  const data = list.data;
  const filtering = Boolean(q || category);

  return (
    <main className="b-screen b-screen--tabs" style={{ gap: 12 }}>
      <LargeTitle title="Movimientos" />

      {fixed.data ? (
        <FixedSection fixed={fixed.data} month={month.data?.items ?? []} today={today} />
      ) : (
        fixed.loading && <LoadingTiles />
      )}

      <div className="search-row">
        <label className="search-field">
          <span className="visually-hidden">Buscar movimientos</span>
          <Icon name="search" size={20} />
          <input
            type="search"
            placeholder="Buscar"
            enterKeyHint="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <div className="b-seg" role="group" aria-label="Periodo" style={{ width: 168 }}>
          {PERIODS.map((p) => (
            <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => setPeriod(p.id)}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {list.loading && !data && <LoadingTiles />}
      {list.error && !data && <ErrorState error={list.error} onRetry={list.reload} />}

      {data?.summary && <Summary s={data.summary} category={category} onCategory={setCategory} />}

      {data &&
        data.items.length === 0 &&
        (filtering ? (
          <EmptyState
            icon="search"
            title="Sin resultados"
            text="No hay movimientos con ese filtro."
            action={
              <button
                type="button"
                className="b-btn b-btn--secondary"
                onClick={() => {
                  setQuery("");
                  setCategory(null);
                }}
              >
                Quitar filtros
              </button>
            }
          />
        ) : (
          <EmptyState
            icon="moves"
            title="Todavía no hay movimientos"
            text="Añade el primero con el botón + de arriba."
          />
        ))}

      {data &&
        groupByDay(data.items).map((g) => (
          <section key={g.date} className="stack" style={{ gap: 8 }} aria-label={dayLabel(g.date, today)}>
            <span className="b-eyebrow sec-title">{dayLabel(g.date, today)}</span>
            <ul className="b-list">
              {g.items.map((t) => (
                <li key={t.id}>
                  <TransactionRow t={t} today={today} showDate={false} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      {category && (
        <p className="visually-hidden" role="status">
          Filtrando por {CATEGORY_LABEL[category]}
        </p>
      )}
    </main>
  );
}
