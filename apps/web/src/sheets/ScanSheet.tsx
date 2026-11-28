import { useRef, useState } from "react";
import { Icon } from "../components/Icon";
import { Sheet } from "../components/Sheet";
import { api } from "../lib/api";
import { draftFromProposal, type MovementProposal } from "../lib/movementDraft";
import { receiptBase64 } from "../lib/receiptImage";
import { useSheet } from "../state/SheetContext";

/**
 * Escaneo de tickets: se hace una foto o se elige una de la galería (o una captura) y la IA lee el gasto.
 * Lo leído no se guarda solo: se abre el formulario ya relleno para revisarlo y confirmar.
 */
export default function ScanSheet() {
  const { open, close } = useSheet();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);
  // La cámara solo se ofrece en dispositivos táctiles (en un ordenador abriría el selector de archivos).
  const touch = matchMedia("(pointer: coarse)").matches;

  async function scan(file: File | undefined) {
    if (!file) return;
    setError(null);
    let image: string;
    try {
      image = await receiptBase64(file);
    } catch {
      return setError("No se ha podido abrir esa foto.");
    }
    setBusy(true);
    try {
      const r = await api<{ proposal: MovementProposal }>("scan.receipt", { image, mime: "image/jpeg" });
      open({ kind: "movement", draft: draftFromProposal(r.proposal, "ticket") });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error, inténtalo más tarde.");
      setBusy(false);
    }
  }

  return (
    <Sheet title="Escanear ticket" onClose={close}>
      <div className="stack" style={{ gap: 16 }}>
        {busy ? (
          <div className="b-tile" style={{ alignItems: "center", padding: 28, gap: 12 }} role="status">
            <span className="chat-spinner" aria-hidden="true" style={{ width: 24, height: 24 }} />
            <p className="b-title" style={{ margin: 0 }}>
              Leyendo el ticket…
            </p>
            <p className="b-sub" style={{ margin: 0 }}>
              Puede tardar unos segundos.
            </p>
          </div>
        ) : (
          <>
            <div className="b-tile b-tile--soft" style={{ gap: 8 }}>
              <span className="b-avatar" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
                <Icon name="receipt" size={18} />
              </span>
              <p className="b-title" style={{ margin: "4px 0 0" }}>
                Haz una foto a un ticket o factura
              </p>
              <p className="b-sub" style={{ margin: 0 }}>
                O elige una foto o una captura de un pago. Lee el comercio, el total y la fecha, y tú
                confirmas antes de guardar. La foto no se guarda.
              </p>
            </div>
            {touch && (
              <button
                type="button"
                className="b-btn b-btn--primary b-btn--block"
                onClick={() => camera.current?.click()}
              >
                <Icon name="camera" size={20} /> Hacer foto
              </button>
            )}
            <button
              type="button"
              className={`b-btn b-btn--block ${touch ? "b-btn--secondary" : "b-btn--primary"}`}
              onClick={() => gallery.current?.click()}
            >
              <Icon name="image" size={20} /> Elegir de mis fotos
            </button>
            <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
              Consejo: que se vea el total y que el ticket ocupe casi toda la foto.
            </p>
            {error && (
              <span className="b-pill b-pill--expense" role="alert" style={{ alignSelf: "flex-start" }}>
                {error}
              </span>
            )}
          </>
        )}
        <input
          ref={camera}
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={(e) => {
            void scan(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <input
          ref={gallery}
          type="file"
          accept="image/*"
          hidden
          onChange={(e) => {
            void scan(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
      </div>
    </Sheet>
  );
}
