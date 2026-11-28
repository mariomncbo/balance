import { useState } from "react";

/** «Borrar…» en rojo; al pulsar pide confirmación dentro de la propia hoja. */
export function DeleteBlock({
  label,
  confirmLabel,
  question,
  detail,
  busy,
  onDelete,
}: {
  label: string;
  /** Texto del botón rojo al confirmar (por defecto, el mismo que el enlace). */
  confirmLabel?: string;
  question: string;
  detail: string;
  busy: boolean;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  if (!confirming) {
    return (
      <button type="button" className="b-btn b-btn--link danger-link" onClick={() => setConfirming(true)}>
        {label}
      </button>
    );
  }
  return (
    <div className="b-tile" style={{ gap: 12 }} role="group" aria-label={question}>
      <p className="b-title" style={{ margin: 0 }}>
        {question}
      </p>
      <p className="b-sub" style={{ margin: 0 }}>
        {detail}
      </p>
      <div style={{ display: "flex", gap: 8 }}>
        <button
          type="button"
          className="b-btn b-btn--secondary b-btn--sm"
          style={{ flex: 1 }}
          onClick={() => setConfirming(false)}
        >
          Cancelar
        </button>
        <button
          type="button"
          className="b-btn b-btn--destructive b-btn--sm"
          style={{ flex: 1 }}
          disabled={busy}
          onClick={onDelete}
        >
          {confirmLabel ?? label}
        </button>
      </div>
    </div>
  );
}
