import { useId } from "react";

/** Ficha con un importe editable (Cuesta / Ya tienes), como `BTileMoneyField` de iOS. */
export function TileMoneyField({
  label,
  value,
  onChange,
  error,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
}) {
  const id = useId();
  return (
    <label className={`b-tile tile-money${error ? " has-error" : ""}`} htmlFor={id}>
      <span className="b-eyebrow">{label}</span>
      <span className="tile-money__row">
        <input
          id={id}
          inputMode="decimal"
          autoComplete="off"
          placeholder="0"
          value={value}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
        <span aria-hidden="true">€</span>
      </span>
      {error && (
        <span className="footnote" role="alert" style={{ color: "var(--expense)" }}>
          {error}
        </span>
      )}
    </label>
  );
}
