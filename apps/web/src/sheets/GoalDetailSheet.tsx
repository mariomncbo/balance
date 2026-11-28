import { useState } from "react";
import { AccountSelect } from "../components/AccountSelect";
import { AmountInput } from "../components/AmountInput";
import { Icon } from "../components/Icon";
import { ErrorState } from "../components/States";
import { Sheet } from "../components/Sheet";
import { api } from "../lib/api";
import { dayLabel, monthName, monthOf, todayMadrid } from "../lib/dates";
import { amountText, euroRound } from "../lib/goals";
import { formatEuro, parseEuro } from "../lib/money";
import type { Balances, Contribution, GoalPlan, Goals } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useData } from "../state/DataContext";
import { useSheet } from "../state/SheetContext";

const QUICK = [1000, 2500, 5000];

/** Ficha de una meta: progreso, botón Aportar (mueve dinero entre cuentas), historial con Deshacer y Editar. */
export default function GoalDetailSheet({ id }: { id: string }) {
  const { close, open } = useSheet();
  const goals = useApi<Goals>("goals.list");
  const accounts = useApi<Balances>("accounts.list");
  const goal = goals.data?.goals.find((g) => g.id === id);
  return (
    <Sheet
      title={goal?.name ?? "Meta"}
      onClose={close}
      leading={
        <button
          type="button"
          className="b-btn b-btn--link"
          style={{ justifySelf: "start", paddingLeft: 0 }}
          onClick={close}
        >
          Cerrar
        </button>
      }
    >
      {goal ? (
        <Detail
          goal={goal}
          accounts={accounts.data?.accounts ?? []}
          onEdit={() => open({ kind: "goal", id })}
        />
      ) : goals.error ? (
        <ErrorState error={goals.error} onRetry={goals.reload} />
      ) : goals.loading ? (
        <p className="b-sub" role="status">
          Cargando…
        </p>
      ) : (
        <p className="b-sub">Esta meta ya no existe. Puede que la hayas borrado.</p>
      )}
    </Sheet>
  );
}

function Detail({
  goal: g,
  accounts,
  onEdit,
}: {
  goal: GoalPlan;
  accounts: Balances["accounts"];
  onEdit: () => void;
}) {
  const { close } = useSheet();
  const { invalidate } = useData();
  const today = todayMadrid();
  const [amount, setAmount] = useState("");
  const [moveMoney, setMoveMoney] = useState(true);
  // Si no se ha elegido nada, destino: la cuenta de la meta (o la primera) y origen: la primera cuenta distinta.
  const [toPick, setToId] = useState<string | null>(null);
  const [fromPick, setFromId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [undoing, setUndoing] = useState<Contribution | null>(null);
  const canMove = accounts.length >= 2;
  const value = parseEuro(amount);

  const defaultTo = accounts.some((a) => a.id === g.accountId)
    ? (g.accountId ?? "")
    : (accounts[0]?.id ?? "");
  const toId = toPick ?? defaultTo;
  const fromId = fromPick ?? accounts.find((a) => a.id !== toId)?.id ?? toId;

  async function contribute() {
    if (!value || value <= 0) {
      setError("Escribe un importe válido, por ejemplo 25");
      return;
    }
    if (canMove && moveMoney && fromId === toId) return;
    setBusy(true);
    setError(null);
    try {
      await api("goals.contribute", {
        id: g.id,
        amount: value,
        ...(canMove && moveMoney ? { fromAccountId: fromId, toAccountId: toId } : {}),
      });
      setAmount("");
      invalidate();
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido aportar.");
      setBusy(false);
    }
  }

  async function undo(c: Contribution) {
    setBusy(true);
    setError(null);
    try {
      await api("goals.uncontribute", { id: g.id, contributionId: c.id });
      invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido deshacer.");
    } finally {
      setBusy(false);
      setUndoing(null);
    }
  }

  const items = g.contributions ?? [];
  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="b-tile" style={{ gap: 10 }}>
        <div className="goal-detail__head">
          <span className="goal-detail__saved b-num">{euroRound(g.saved)}</span>
          <span className="subhead b-num" style={{ color: "var(--text-secondary)" }}>
            de {euroRound(g.target)}
          </span>
          <span
            className="subhead b-num"
            style={{ marginLeft: "auto", color: "var(--accent-text)", fontWeight: 800 }}
          >
            {g.progress} %
          </span>
        </div>
        <span className="b-progress" role="progressbar" aria-label="Progreso" aria-valuenow={g.progress}>
          <span className="b-progress__fill" style={{ display: "block", width: `${g.progress}%` }} />
        </span>
        {g.done ? (
          <span className="footnote" style={{ color: "var(--income)", fontWeight: 700 }}>
            ¡Meta conseguida!
          </span>
        ) : g.behind ? (
          <span className="footnote" style={{ color: "var(--warning)", fontWeight: 700 }}>
            Te faltan {euroRound(g.remaining)} · aparta {amountText(g)} · con retraso
          </span>
        ) : (
          <span className="footnote" style={{ color: "var(--text-secondary)" }}>
            Te faltan {euroRound(g.remaining)} · aparta{" "}
            {g.short
              ? amountText(g)
              : `${amountText(g)} hasta ${monthName(monthOf(g.deadline)).toLowerCase()}`}
          </span>
        )}
      </div>

      {!g.done && (
        <div className="b-tile b-tile--soft" style={{ gap: 12 }}>
          <h3 className="b-title" style={{ margin: 0 }}>
            Aportar
          </h3>
          <div style={{ display: "flex", gap: 8 }}>
            {QUICK.map((c) => (
              <button
                key={c}
                type="button"
                className="b-chip"
                aria-pressed={value === c}
                onClick={() => setAmount(String(c / 100))}
              >
                +{c / 100} €
              </button>
            ))}
          </div>
          <AmountInput label="Importe de la aportación" value={amount} onChange={setAmount} size="sm" />
          {canMove ? (
            <>
              <div className="row-between">
                <span className="subhead" style={{ fontWeight: 600 }}>
                  Mover el dinero entre cuentas
                </span>
                <button
                  type="button"
                  className="b-switch"
                  role="switch"
                  aria-checked={moveMoney}
                  aria-label="Mover el dinero entre cuentas"
                  onClick={() => setMoveMoney(!moveMoney)}
                >
                  <span className="b-switch__knob" />
                </button>
              </div>
              {moveMoney && (
                <>
                  <AccountSelect label="Sale de" value={fromId} accounts={accounts} onChange={setFromId} />
                  <AccountSelect label="Va a" value={toId} accounts={accounts} onChange={setToId} />
                  {fromId === toId && (
                    <p className="footnote" style={{ margin: 0, color: "var(--expense)" }}>
                      Elige dos cuentas distintas.
                    </p>
                  )}
                </>
              )}
            </>
          ) : (
            <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Con una sola cuenta, la aportación solo sube la meta. Añade otra cuenta para mover dinero entre
              ellas.
            </p>
          )}
          {error && (
            <p className="footnote" role="alert" style={{ margin: 0, color: "var(--expense)" }}>
              {error}
            </p>
          )}
          <button
            type="button"
            className="b-btn b-btn--primary b-btn--block"
            disabled={busy || !value || value <= 0 || (canMove && moveMoney && fromId === toId)}
            onClick={() => void contribute()}
          >
            {busy ? "Aportando…" : "Aportar"}
          </button>
        </div>
      )}

      <section className="stack" style={{ gap: 8 }} aria-labelledby="aportaciones">
        <h3 className="b-eyebrow sec-title" id="aportaciones">
          Aportaciones
        </h3>
        {items.length === 0 ? (
          <p className="b-sub" style={{ margin: 0, paddingLeft: 4 }}>
            Todavía no has aportado nada a esta meta.
          </p>
        ) : (
          <ul className="b-list">
            {items.map((c) => (
              <li key={c.id}>
                <div className="b-row contribution-row">
                  <span className="b-avatar b-avatar--accent">
                    <Icon name={c.transferId ? "swap" : "plus"} size={18} />
                  </span>
                  <div className="b-row__main">
                    <p className="b-money b-money--income" style={{ margin: 0 }}>
                      {formatEuro(c.amount, { signed: true })}
                    </p>
                    <p className="b-sub">
                      {dayLabel(c.date, today) + (c.transferId ? " · entre cuentas" : "")}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="b-btn b-btn--sm b-btn--soft"
                    disabled={busy}
                    onClick={() => setUndoing(c)}
                  >
                    Deshacer
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {undoing && (
          <div className="b-tile" style={{ gap: 12 }} role="group" aria-label="¿Deshacer esta aportación?">
            <p className="b-title" style={{ margin: 0 }}>
              ¿Deshacer esta aportación?
            </p>
            <p className="b-sub" style={{ margin: 0 }}>
              {undoing.transferId
                ? `Se quitarán ${formatEuro(undoing.amount)} de la meta y el dinero volverá a la cuenta de origen.`
                : `Se quitarán ${formatEuro(undoing.amount)} de la meta.`}
            </p>
            <div style={{ display: "flex", gap: 8 }}>
              <button
                type="button"
                className="b-btn b-btn--secondary b-btn--sm"
                style={{ flex: 1 }}
                onClick={() => setUndoing(null)}
              >
                Cancelar
              </button>
              <button
                type="button"
                className="b-btn b-btn--destructive b-btn--sm"
                style={{ flex: 1 }}
                disabled={busy}
                onClick={() => void undo(undoing)}
              >
                Deshacer aportación
              </button>
            </div>
          </div>
        )}
      </section>

      <button type="button" className="b-btn b-btn--secondary b-btn--block" onClick={onEdit}>
        Editar meta
      </button>
    </div>
  );
}
