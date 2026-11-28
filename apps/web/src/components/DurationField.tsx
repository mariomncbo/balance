import { useId } from "react";
import { TIME_UNITS, UNIT_LABEL } from "../lib/timeUnit";
import type { TimeUnit } from "../lib/types";

/** Plazo libre: número + Días / Semanas / Meses / Años, como `BDurationField` de iOS. */
export function DurationField({
  label,
  amount,
  unit,
  onAmount,
  onUnit,
  error,
}: {
  label: string;
  amount: string;
  unit: TimeUnit;
  onAmount: (v: string) => void;
  onUnit: (u: TimeUnit) => void;
  error?: string | null;
}) {
  const id = useId();
  return (
    <div className="duration-field">
      <label className="b-eyebrow" htmlFor={id} style={{ paddingLeft: 4 }}>
        {label}
      </label>
      <div className="duration-field__row">
        <input
          id={id}
          className={`duration-field__num${error ? " has-error" : ""}`}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          placeholder="6"
          value={amount}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onAmount(e.target.value)}
        />
        <div className="b-seg" role="group" aria-label={`${label}: unidad`} style={{ flex: 1 }}>
          {TIME_UNITS.map((u) => (
            <button key={u} type="button" aria-pressed={unit === u} onClick={() => onUnit(u)}>
              {UNIT_LABEL[u]}
            </button>
          ))}
        </div>
      </div>
      {error && (
        <span className="footnote" role="alert" style={{ color: "var(--expense)", paddingLeft: 4 }}>
          {error}
        </span>
      )}
    </div>
  );
}
