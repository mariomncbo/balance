import { Icon } from "../components/Icon";
import { Sheet } from "../components/Sheet";
import { parseExcluded, toggleExcluded, useExcludedRaw } from "../lib/excludedAccounts";
import { formatEuro } from "../lib/money";
import type { Home } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useSheet } from "../state/SheetContext";

/** Elegir qué cuentas se suman al saldo total de Principal. */
export default function TotalSheet() {
  const { close } = useSheet();
  const { data } = useApi<Home>("home");
  const excluded = parseExcluded(useExcludedRaw());
  const accounts = data?.balances.accounts ?? [];
  return (
    <Sheet
      title="Saldo total"
      onClose={close}
      leading={
        <button
          type="button"
          className="b-btn b-btn--link"
          style={{ justifySelf: "start", paddingLeft: 0 }}
          onClick={close}
        >
          Hecho
        </button>
      }
    >
      <div className="stack" style={{ gap: 16 }}>
        <p className="b-sub">
          Marca las cuentas que se suman al saldo total. Las que quites siguen en tu lista, pero no cuentan en
          el número.
        </p>
        <ul className="b-list">
          {accounts.map((a) => {
            const on = !excluded.has(a.id);
            return (
              <li key={a.id}>
                <button
                  type="button"
                  className="total-row"
                  role="checkbox"
                  aria-checked={on}
                  onClick={() => toggleExcluded(a.id)}
                >
                  <span className={`total-check${on ? " on" : ""}`}>
                    {on && <Icon name="check" size={14} />}
                  </span>
                  <span className="subhead" style={{ flexGrow: 1, textAlign: "left" }}>
                    {a.name}
                  </span>
                  <span className="subhead b-num" style={{ fontWeight: 600 }}>
                    {formatEuro(a.balance)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Sheet>
  );
}
