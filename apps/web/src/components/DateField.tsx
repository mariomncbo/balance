import { useId } from "react";
import { dateWithYear } from "../lib/dates";

/** Fecha con el aspecto de iOS: píldora con «28 nov 2026»; el <input type="date"> real va encima, invisible. */
export function DateField({
  label,
  value,
  onChange,
  error,
  help,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | null;
  help?: string;
}) {
  const id = useId();
  return (
    <div className={`b-field${error ? " b-field--error" : ""}`}>
      <label className="b-label" htmlFor={id}>
        {label}
      </label>
      <div className="select-face date-face">
        <span className="date-pill">{value ? dateWithYear(value) : "Elige una fecha"}</span>
        <input
          id={id}
          type="date"
          className="select-native"
          value={value}
          aria-invalid={error ? true : undefined}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {(error || help) && (
        <span className="b-help" role={error ? "alert" : undefined}>
          {error ?? help}
        </span>
      )}
    </div>
  );
}
