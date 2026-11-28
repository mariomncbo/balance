import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { DeleteBlock } from "../components/DeleteBlock";
import { Header } from "../components/Header";
import { Icon } from "../components/Icon";
import { ErrorState, LoadingTiles } from "../components/States";
import { api } from "../lib/api";
import { CATEGORY_ICON, CATEGORY_LABEL, SOURCE_LABEL } from "../lib/categories";
import { longDate } from "../lib/dates";
import { formatEuro } from "../lib/money";
import type { Balances, Transaction } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useData } from "../state/DataContext";
import { useSheet } from "../state/SheetContext";

export default function MovementDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const { open } = useSheet();
  const { invalidate } = useData();
  const tx = useApi<Transaction>("transactions.get", { id });
  const accounts = useApi<Balances>("accounts.list");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const t = tx.data;
  const account = accounts.data?.accounts.find((a) => a.id === t?.accountId);
  const income = (t?.amount ?? 0) > 0;
  const transfer = Boolean(t?.transfer);

  async function remove() {
    setBusy(true);
    try {
      await api("transactions.delete", { id });
      invalidate();
      navigate(-1);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido borrar.");
      setBusy(false);
    }
  }

  return (
    <main className="b-screen" style={{ gap: 14 }}>
      <Header
        right={
          t && !transfer ? (
            <button
              type="button"
              className="b-back"
              aria-label="Editar movimiento"
              onClick={() => open({ kind: "movement", mode: "mano", id })}
            >
              <Icon name="pencil" size={18} />
            </button>
          ) : undefined
        }
      />
      {tx.error && !t && <ErrorState error={tx.error} onRetry={tx.reload} />}
      {tx.loading && !t && <LoadingTiles rows={3} />}
      {t && (
        <>
          <div className="stack" style={{ gap: 10 }}>
            <div className="b-tile" style={{ alignItems: "center", gap: 8, padding: 24 }}>
              <span
                className={`b-avatar${transfer ? " b-avatar--accent" : income ? " b-avatar--income" : ""}`}
                style={{ width: 56, height: 56 }}
              >
                <Icon name={transfer ? "swap" : CATEGORY_ICON[t.category]} size={25} />
              </span>
              <h1 className="b-title" style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>
                {t.concept}
              </h1>
              <span
                className="b-big"
                style={{ fontSize: 40, color: income && !transfer ? "var(--income)" : undefined }}
              >
                {formatEuro(t.amount, { signed: true })}
              </span>
              <span className="b-sub">{longDate(t.date)}</span>
            </div>
            <div className="b-grid">
              <div className="b-tile" style={{ gap: 2 }}>
                <span className="b-eyebrow">Categoría</span>
                <span className="b-title">{transfer ? "Transferencia" : CATEGORY_LABEL[t.category]}</span>
              </div>
              <div className="b-tile" style={{ gap: 2 }}>
                <span className="b-eyebrow">Cuenta</span>
                <span className="b-title">{account?.name ?? "Sin cuenta"}</span>
              </div>
            </div>
            <div className="b-grid">
              {transfer ? (
                <div className="b-tile b-tile--soft" style={{ gap: 2 }}>
                  <span className="footnote" style={{ color: "var(--accent-text)", fontWeight: 700 }}>
                    Tipo
                  </span>
                  <span className="b-title">{income ? "Entra en la cuenta" : "Sale de la cuenta"}</span>
                </div>
              ) : (
                <div className={`b-tile ${income ? "b-tile--income" : "b-tile--expense"}`} style={{ gap: 2 }}>
                  <span
                    className="footnote"
                    style={{ color: income ? "var(--income)" : "var(--expense)", fontWeight: 700 }}
                  >
                    Tipo
                  </span>
                  <span className="b-title">{income ? "Ingreso" : "Gasto"}</span>
                </div>
              )}
              <div className="b-tile b-tile--soft" style={{ gap: 2 }}>
                <span className="footnote" style={{ color: "var(--accent-text)", fontWeight: 700 }}>
                  Origen
                </span>
                <span className="b-title">{SOURCE_LABEL[t.source] || "A mano"}</span>
              </div>
            </div>
            {t.note && (
              <div className="b-tile" style={{ gap: 2 }}>
                <span className="b-eyebrow">Nota</span>
                <span style={{ fontSize: 17 }}>{t.note}</span>
              </div>
            )}
          </div>
          {error && (
            <p
              className="footnote"
              role="alert"
              style={{ color: "var(--expense)", textAlign: "center", margin: 0 }}
            >
              {error}
            </p>
          )}
          {t.transfer?.goalId ? (
            <div className="b-tile b-tile--soft" style={{ gap: 10 }}>
              <p className="b-title" style={{ margin: 0 }}>
                Se gestiona desde la meta
              </p>
              <p className="b-sub" style={{ margin: 0 }}>
                Es una aportación a una meta. Para cambiarla o deshacerla, hazlo desde la meta: así las dos
                cuentas quedan siempre cuadradas.
              </p>
              <button
                type="button"
                className="b-btn b-btn--primary b-btn--sm"
                style={{ alignSelf: "flex-start" }}
                onClick={() => open({ kind: "goalDetail", id: t.transfer?.goalId ?? "" })}
              >
                Ver meta
              </button>
            </div>
          ) : transfer ? (
            <div className="b-tile b-tile--soft" style={{ gap: 6 }}>
              <p className="b-title" style={{ margin: 0 }}>
                Transferencia entre cuentas
              </p>
              <p className="b-sub" style={{ margin: 0 }}>
                Este movimiento no se puede editar ni borrar por separado.
              </p>
            </div>
          ) : (
            <DeleteBlock
              label="Borrar movimiento"
              confirmLabel="Borrar"
              question="¿Borrar este movimiento?"
              detail="No se puede deshacer. El saldo de la cuenta se recalculará."
              busy={busy}
              onDelete={() => void remove()}
            />
          )}
        </>
      )}
    </main>
  );
}
