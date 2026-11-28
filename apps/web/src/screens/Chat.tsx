import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import { Header } from "../components/Header";
import { Icon } from "../components/Icon";
import { api, ApiError } from "../lib/api";
import {
  addMessage,
  clearChat,
  getChat,
  updateMessage,
  useChat,
  type ChatMessage,
  type ChatProposal,
} from "../lib/chatStore";
import { todayMadrid } from "../lib/dates";
import { useData } from "../state/DataContext";

interface ChatReply {
  kind: string;
  text?: string;
  route?: string;
  action?: string;
  proposal?: ChatProposal;
  ai?: boolean;
  offTopic?: boolean;
}

/** Preguntas sugeridas: se resuelven siempre sin IA en el servidor. */
const CHIPS = [
  { id: "help", label: "¿En qué me puedes ayudar?" },
  { id: "spent_month", label: "¿Cuánto gasté este mes?" },
  { id: "top_categories", label: "¿En qué gasto más?" },
  { id: "goals_status", label: "¿Voy bien con mis metas?" },
  { id: "pending_payments", label: "¿Qué pagos me quedan este mes?" },
];

const ROUTES: Record<string, { label: string; to: string }> = {
  shortcut: { label: "Abrir la guía del Atajo", to: "/atajo" },
  settings: { label: "Ir a Ajustes", to: "/ajustes" },
  goals: { label: "Ver mis metas", to: "/metas" },
  movements: { label: "Ver movimientos", to: "/movimientos" },
};

export default function Chat() {
  const messages = useChat();
  const navigate = useNavigate();
  const { invalidate } = useData();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const canSend = !busy && input.trim() !== "";

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end", behavior: messages.length > 1 ? "smooth" : "auto" });
  }, [messages.length, busy]);

  async function ask(params: Record<string, unknown>) {
    setBusy(true);
    try {
      const r = await api<ChatReply>("chat.ask", params);
      addMessage({
        role: "bot",
        text: r.text ?? "Error, inténtalo más tarde.",
        route: r.route,
        action: r.action,
        proposal: r.proposal,
        ai: r.ai === true,
      });
    } catch (e) {
      // El servidor ya da el mensaje adecuado («Error, inténtalo más tarde.» o el del límite diario).
      const status = e instanceof ApiError ? e.status : 0;
      addMessage({
        role: "bot",
        text:
          (status === 429 || status === 503) && e instanceof Error
            ? e.message
            : "Error, inténtalo más tarde.",
        isError: true,
      });
    } finally {
      setBusy(false);
    }
  }

  async function sendText() {
    const text = input.trim();
    if (!text || busy) return;
    setInput("");
    if (field.current) field.current.style.height = "";
    // Contexto para seguimientos («¿y el mes pasado?»): los 4 últimos mensajes. Solo viajan con la pregunta.
    const history = getChat()
      .filter((m) => !m.isError)
      .slice(-4)
      .map((m) => ({ role: m.role, text: m.text.slice(0, 600), ai: m.ai === true }));
    addMessage({ role: "user", text });
    await ask({ text: text.slice(0, 500), history });
  }

  async function sendChip(chip: { id: string; label: string }) {
    if (busy) return;
    addMessage({ role: "user", text: chip.label });
    await ask({ chip: chip.id });
  }

  async function confirm(m: ChatMessage) {
    const p = m.proposal;
    if (!p) return;
    updateMessage(m.id, { card: "saving" });
    try {
      if (m.action === "goal") {
        await api("goals.create", {
          name: p.name ?? "",
          target: p.target ?? 0,
          durationAmount: p.durationAmount ?? 1,
          durationUnit: p.durationUnit ?? "month",
        });
      } else {
        await api("transactions.create", {
          accountId: p.accountId ?? "",
          amount: p.amount ?? 0,
          concept: p.concept ?? "",
          category: p.category ?? "otros",
          date: p.date ?? todayMadrid(),
          source: "manual",
        });
      }
      updateMessage(m.id, { card: "done" });
      invalidate();
    } catch (e) {
      updateMessage(m.id, { card: "pending" });
      addMessage({
        role: "bot",
        text: `No se pudo guardar: ${e instanceof Error ? e.message : "inténtalo de nuevo."}`,
        isError: true,
      });
    }
  }

  return (
    <div className="chat-screen">
      <div className="chat-head">
        <Header
          title="Asistente"
          right={
            messages.length > 0 ? (
              <button type="button" className="chat-new" aria-label="Nueva conversación" onClick={clearChat}>
                <Icon name="compose" size={20} />
              </button>
            ) : undefined
          }
        />
      </div>

      <div className="chat-scroll">
        <div className="chat-list">
          {messages.length === 0 && (
            <div className="stack" style={{ gap: 14, paddingTop: 8 }}>
              <span
                className="b-avatar"
                style={{ width: 48, height: 48, background: "var(--accent)", color: "var(--on-accent)" }}
              >
                <Icon name="spark" size={22} />
              </span>
              <h1 className="b-h1">¿Qué quieres saber de tu dinero?</h1>
              <p className="b-sub" style={{ margin: 0 }}>
                Pregúntame por tus gastos, tu saldo o tus metas. También puedes apuntar un gasto: «12 € en
                Mercadona».
              </p>
              <div className="stack" style={{ gap: 8, alignItems: "flex-start", paddingTop: 4 }}>
                {CHIPS.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    className="b-btn b-btn--soft b-btn--sm"
                    disabled={busy}
                    onClick={() => void sendChip(c)}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) =>
            m.role === "user" ? (
              <div key={m.id} className="chat-row chat-row--user">
                <p className="chat-bubble chat-bubble--user">{m.text}</p>
              </div>
            ) : (
              <div key={m.id} className="chat-bubble chat-bubble--bot">
                <p style={{ margin: 0, color: m.isError ? "var(--expense)" : undefined }}>{m.text}</p>
                {m.proposal && (
                  <>
                    {(m.card === "pending" || m.card === "saving") && (
                      <div style={{ display: "flex", gap: 8 }}>
                        <button
                          type="button"
                          className="b-btn b-btn--primary b-btn--sm"
                          disabled={m.card === "saving"}
                          onClick={() => void confirm(m)}
                        >
                          {m.card === "saving" ? "Guardando…" : "Confirmar"}
                        </button>
                        <button
                          type="button"
                          className="b-btn b-btn--secondary b-btn--sm"
                          disabled={m.card === "saving"}
                          onClick={() => updateMessage(m.id, { card: "discarded" })}
                        >
                          Descartar
                        </button>
                      </div>
                    )}
                    {m.card === "done" && (
                      <span className="footnote" style={{ color: "var(--income)", fontWeight: 700 }}>
                        <Icon name="check" size={14} /> {m.action === "goal" ? "Meta creada" : "Apuntado"}
                      </span>
                    )}
                    {m.card === "discarded" && (
                      <span className="footnote" style={{ color: "var(--text-secondary)" }}>
                        Descartado
                      </span>
                    )}
                  </>
                )}
                {m.route && ROUTES[m.route] && (
                  <button
                    type="button"
                    className="b-btn b-btn--soft b-btn--sm"
                    style={{ alignSelf: "flex-start" }}
                    onClick={() => navigate(ROUTES[m.route ?? ""]?.to ?? "/")}
                  >
                    {ROUTES[m.route]?.label}
                  </button>
                )}
              </div>
            ),
          )}

          {busy && (
            <div
              className="chat-bubble chat-bubble--bot chat-typing"
              role="status"
              aria-label="El asistente está escribiendo"
            >
              <span className="chat-spinner" aria-hidden="true" />
              <span className="b-sub">Escribiendo…</span>
            </div>
          )}
          <div ref={end} />
        </div>
      </div>

      <div className="chat-input">
        {messages.length > 0 && (
          <div className="chat-chips">
            {CHIPS.map((c) => (
              <button
                key={c.id}
                type="button"
                className="b-btn b-btn--soft b-btn--sm"
                disabled={busy}
                onClick={() => void sendChip(c)}
              >
                {c.label}
              </button>
            ))}
          </div>
        )}
        <div className="chat-compose">
          <textarea
            ref={field}
            rows={1}
            value={input}
            placeholder="Escribe tu pregunta"
            enterKeyHint="send"
            aria-label="Escribe tu pregunta"
            onChange={(e) => {
              setInput(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 110)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void sendText();
              }
            }}
          />
          <button
            type="button"
            className="chat-send"
            aria-label="Enviar"
            disabled={!canSend}
            onClick={() => void sendText()}
          >
            <Icon name="arrowUp" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
