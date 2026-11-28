import { CATEGORY_ICON } from "../lib/categories";
import { formatEuro } from "../lib/money";
import type { Recurring } from "../lib/types";
import { Icon } from "./Icon";

/** Fila de un fijo (gasto, préstamo o ingreso). Al pulsarla se edita. */
export function FixedRow({
  r,
  subtitle,
  highlight = false,
  onOpen,
}: {
  r: Recurring;
  subtitle: string;
  highlight?: boolean;
  onOpen: () => void;
}) {
  const income = r.kind === "income";
  const amount = formatEuro(income ? r.amount : -r.amount, { signed: true });
  const icon = income ? "arrowDown" : r.kind === "loan" ? "bank" : CATEGORY_ICON[r.category];
  const avatar = income ? " b-avatar--income" : highlight ? " b-avatar--warning" : "";
  return (
    <button
      type="button"
      className="b-row b-row--button"
      onClick={onOpen}
      aria-label={`${r.concept}, ${amount}, ${subtitle}. Editar`}
    >
      <span className={`b-avatar${avatar}`}>
        <Icon name={icon} size={18} />
      </span>
      <div className="b-row__main">
        <p className="b-title">{r.concept}</p>
        <p className={`footnote fixed-sub${highlight ? " is-warning" : ""}`}>{subtitle}</p>
      </div>
      <span className={`b-money${income ? " b-money--income" : ""}`}>{amount}</span>
    </button>
  );
}
