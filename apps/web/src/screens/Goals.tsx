import { EmptyState, ErrorState, LoadingTiles } from "../components/States";
import { Icon } from "../components/Icon";
import { LargeTitle } from "../components/LargeTitle";
import { Ring } from "../components/Ring";
import { monthOf, monthShort, monthTitle } from "../lib/dates";
import { amountText, euroRound, spelled } from "../lib/goals";
import type { GoalPlan, Goals as GoalsData } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useSheet } from "../state/SheetContext";

function Status({ g }: { g: GoalPlan }) {
  if (g.done)
    return (
      <span className="b-pill b-pill--income">
        <Icon name="check" size={14} />
        Conseguida
      </span>
    );
  if (g.behind)
    return (
      <span className="b-pill b-pill--warning">
        <Icon name="warning" size={14} />
        <span>{amountText(g)} · con retraso</span>
      </span>
    );
  if (g.short) return <span className="b-pill b-pill--accent">{amountText(g)}</span>;
  return (
    <span className="b-pill b-pill--accent">
      {amountText(g)} · {monthShort(monthOf(g.deadline))}
    </span>
  );
}

function RingTile({ g, onOpen }: { g: GoalPlan; onOpen: () => void }) {
  return (
    <button type="button" className="b-tile tile-btn goal-ring" style={{ gap: 6.6 }} onClick={onOpen}>
      <Ring percent={g.progress} label={`${g.name}: ${g.progress} %`} />
      <span className="b-title goal-name" style={{ marginTop: 4 }}>
        {g.name}
      </span>
      <span className="footnote b-num" style={{ color: "var(--text-secondary)" }}>
        {euroRound(g.saved)} de {euroRound(g.target)}
      </span>
      <Status g={g} />
    </button>
  );
}

function WideTile({ g, onOpen }: { g: GoalPlan; onOpen: () => void }) {
  return (
    <button type="button" className="b-tile tile-btn" style={{ gap: 10.5 }} onClick={onOpen}>
      <span className="goal-wide__head">
        <span className="b-title goal-name">{g.name}</span>
        <span className="b-num goal-wide__amount">
          <b>{euroRound(g.saved)}</b>
          <span> de {euroRound(g.target)}</span>
        </span>
      </span>
      <span className="b-progress" role="progressbar" aria-label="Progreso" aria-valuenow={g.progress}>
        <span className="b-progress__fill" style={{ display: "block", width: `${g.progress}%` }} />
      </span>
      <span className="row-between footnote" style={{ color: "var(--text-secondary)" }}>
        {g.done ? (
          <span style={{ color: "var(--income)", fontWeight: 700 }}>Conseguida</span>
        ) : g.behind ? (
          <span style={{ color: "var(--warning)", fontWeight: 700 }}>Aparta {amountText(g)} · con retraso</span>
        ) : (
          <span>
            Aparta <b style={{ color: "var(--accent-text)" }}>{amountText(g)}</b>
          </span>
        )}
        {!g.short && <span>{monthTitle(monthOf(g.deadline))}</span>}
      </span>
    </button>
  );
}

export default function Goals() {
  const { data, error, loading, reload } = useApi<GoalsData>("goals.list");
  const { open } = useSheet();
  const openGoal = (id: string) => open({ kind: "goalDetail", id });
  const rings = data?.goals.slice(0, 2) ?? [];
  const rest = data?.goals.slice(2) ?? [];

  return (
    <main className="b-screen b-screen--tabs" style={{ gap: 12 }}>
      <LargeTitle title="Metas" />
      {loading && !data && <LoadingTiles />}
      {error && !data && <ErrorState error={error} onRetry={reload} />}

      {data && data.goals.length === 0 && (
        <div style={{ paddingTop: 60 }}>
          <EmptyState
            icon="target"
            title="Todavía no tienes metas"
            text="Un coche, una casa, un viaje, una PS5… Crea una meta y te diremos cuánto apartar cada mes."
            action={
              <button type="button" className="b-btn b-btn--primary" onClick={() => open({ kind: "goal" })}>
                Crear meta
              </button>
            }
          />
        </div>
      )}

      {data && data.goals.length > 0 && (
        <div className="stack" style={{ gap: 10 }}>
          <div className="b-tile b-tile--accent" style={{ padding: 18, gap: 4 }}>
            <span className="b-eyebrow">Para cumplir todas tus metas</span>
            <span className="b-big">
              {formatMonthly(data.monthlyTotal)} al mes
            </span>
            <span className="footnote" style={{ fontWeight: 600 }}>
              Llevas {euroRound(data.saved)} de {euroRound(data.target)}{" "}
              {data.goals.length === 1 ? "en tu meta" : `entre las ${spelled(data.goals.length)}`}
            </span>
          </div>

          <div className="b-grid">
            {rings.map((g) => (
              <RingTile key={g.id} g={g} onOpen={() => openGoal(g.id)} />
            ))}
          </div>
          {rest.map((g) => (
            <WideTile key={g.id} g={g} onOpen={() => openGoal(g.id)} />
          ))}

          <button
            type="button"
            className="b-tile b-tile--soft tile-btn goal-create"
            onClick={() => open({ kind: "goal" })}
          >
            <Icon name="plus" size={20} />
            <span>Crear meta</span>
          </button>
        </div>
      )}
    </main>
  );
}

const formatMonthly = euroRound;
