import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { api } from "../lib/api";
import { draftFromProposal, type MovementProposal } from "../lib/movementDraft";
import { useSheet } from "../state/SheetContext";

/**
 * Opción «IA» del «+»: solo un campo de texto sobre el teclado. Al enviar, el servidor entiende la frase
 * (reglas primero, Gemini si hace falta) y se abre el formulario de nuevo movimiento relleno.
 */
export function AIInputBar() {
  const { open, close } = useSheet();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lift, setLift] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const canSend = !busy && text.trim() !== "";

  useEffect(() => {
    // El menú del «+» tarda un instante en cerrarse: después se enfoca el campo y sale el teclado.
    const t = setTimeout(() => field.current?.focus(), 250);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKey);
    };
  }, [close]);

  // En el iPhone el teclado no empuja los elementos fijos: se sube la barra lo que ocupa el teclado.
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setLift(Math.max(0, window.innerHeight - (vv.height + vv.offsetTop)));
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  async function send() {
    const clean = text.trim();
    if (!clean) return close();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const r = await api<{ proposal: MovementProposal; via: string }>("parse.movement", {
        text: clean.slice(0, 300),
      });
      open({ kind: "movement", draft: draftFromProposal(r.proposal, r.via === "ai" ? "ia" : "manual") });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error, inténtalo más tarde.");
      setBusy(false);
      field.current?.focus();
    }
  }

  return (
    <div className="ai-layer">
      <button type="button" className="ai-scrim" aria-label="Cerrar" tabIndex={-1} onClick={close} />
      <div className="ai-bar" style={{ bottom: lift }}>
        {error && (
          <p
            className="footnote"
            role="alert"
            style={{ color: "var(--expense)", padding: "0 6px", margin: 0 }}
          >
            {error}
          </p>
        )}
        <form
          className="ai-field"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <input
            ref={field}
            value={text}
            disabled={busy}
            maxLength={300}
            enterKeyHint="send"
            autoComplete="off"
            aria-label="Movimiento"
            onChange={(e) => setText(e.target.value)}
          />
          <button type="submit" className="ai-send" aria-label="Enviar" disabled={!canSend && !busy}>
            {busy ? (
              <span className="chat-spinner ai-spin" aria-hidden="true" />
            ) : (
              <Icon name="arrowUp" size={20} />
            )}
          </button>
        </form>
      </div>
    </div>
  );
}
