import { useState, type ReactNode } from "react";
import { useNavigate } from "react-router";
import { DeleteBlock } from "../components/DeleteBlock";
import { Header } from "../components/Header";
import { Icon } from "../components/Icon";
import { ErrorState, LoadingTiles } from "../components/States";
import { api } from "../lib/api";
import { env } from "../lib/env";
import type { Balances } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useData } from "../state/DataContext";

interface ShortcutStatus {
  active: boolean;
  hint: string | null;
  createdAt: string | null;
  lastUsedAt: string | null;
  accountId: string | null;
}

// La clave personal se guarda en este dispositivo para poder copiarla otra vez (en iOS, en el llavero).
const KEY = "balance.shortcutKey";
const readToken = (): string | null => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const saveToken = (t: string | null) => {
  try {
    if (t) localStorage.setItem(KEY, t);
    else localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento: la clave no se podrá copiar de nuevo */
  }
};

const endpoint = `${env.supabaseUrl}/functions/v1/shortcut`;

/** Texto para que la IA de Atajos monte el atajo (incluye la clave personal). */
const aiPrompt = (key: string) =>
  `Crea un atajo llamado «Balance» que empiece con el bloque «Al usar Cualquier tarjeta», con Automatización = activada.
Debajo de ese bloque, añade «Obtener contenido de URL» con la URL ${endpoint}, método POST.
- Cabecera de la solicitud: clave X-Balance-Key, valor ${key}.
- Cuerpo de la solicitud en JSON con tres campos de texto, usando la «Entrada del atajo» (una transacción de Wallet): amount = su importe, merchant = su comercio, card = su tarjeta o pase.
No añadas otras acciones.`;

function when(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("es-ES", {
    day: "numeric",
    month: "long",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <section className="b-tile" style={{ padding: 16 }} aria-label={`Paso ${n}: ${title}`}>
      <div className="step-row">
        <span className="step-num" aria-hidden="true">
          {n}
        </span>
        <div className="stack" style={{ gap: 8, minWidth: 0, flex: 1 }}>
          <p className="b-title" style={{ margin: 0 }}>
            {title}
          </p>
          {children}
        </div>
      </div>
    </section>
  );
}

const Bullet = ({ children, indent = false }: { children: ReactNode; indent?: boolean }) => (
  <p className="footnote step-bullet" style={{ paddingLeft: indent ? 14 : 0 }}>
    <span style={{ color: "var(--text-secondary)" }}>{indent ? "–" : "•"}</span>
    <span>{children}</span>
  </p>
);

export default function ShortcutGuide() {
  const navigate = useNavigate();
  const { invalidate } = useData();
  const status = useApi<ShortcutStatus>("shortcut.status");
  const accounts = useApi<Balances>("accounts.list");
  const [token, setToken] = useState<string | null>(readToken);
  const [mode, setMode] = useState<"ai" | "manual">("ai");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [confirmRegenerate, setConfirmRegenerate] = useState(false);

  const active = status.data?.active ? status.data : null;
  // La clave guardada en este dispositivo solo sirve si coincide con la activa.
  const usableToken = token && active?.hint && token.endsWith(active.hint) ? token : null;

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      setTimeout(() => setCopied((c) => (c === what ? null : c)), 2000);
    } catch {
      setError("No se ha podido copiar. Prueba otra vez.");
    }
  }

  async function create() {
    setBusy(true);
    setError(null);
    setConfirmRegenerate(false);
    try {
      const created = await api<{ token: string }>("shortcut.create");
      saveToken(created.token);
      setToken(created.token);
      invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido crear la clave.");
    } finally {
      setBusy(false);
    }
  }

  async function revoke() {
    setBusy(true);
    setError(null);
    try {
      await api("shortcut.revoke");
      saveToken(null);
      setToken(null);
      invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido desactivar.");
    } finally {
      setBusy(false);
    }
  }

  async function setAccount(id: string) {
    try {
      await api("shortcut.account", { accountId: id || null });
      invalidate();
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido cambiar la cuenta.");
    }
  }

  const newKeyButton = (
    <button
      type="button"
      className="b-btn b-btn--primary b-btn--sm"
      style={{ alignSelf: "flex-start" }}
      disabled={busy}
      onClick={() => setConfirmRegenerate(true)}
    >
      Nueva clave
    </button>
  );
  const createButton = (
    <button
      type="button"
      className="b-btn b-btn--primary b-btn--sm"
      style={{ alignSelf: "flex-start" }}
      disabled={busy}
      onClick={() => void create()}
    >
      {busy ? "Creando…" : "Crear clave"}
    </button>
  );
  const openShortcuts = (
    <a className="b-btn b-btn--soft b-btn--sm" href="shortcuts://">
      Abrir Atajos
    </a>
  );
  const payStep = (
    <p className="subhead" style={{ margin: 0, color: "var(--text-secondary)" }}>
      Tu próximo pago aparecerá solo en Movimientos, con el origen «Atajo».
    </p>
  );

  return (
    <main className="b-screen" style={{ gap: 14 }}>
      <Header />
      <div className="stack" style={{ gap: 6 }}>
        <h1 className="b-h1">Pagos apuntados solos</h1>
        <p className="b-lead">
          {mode === "ai"
            ? "Cada pago con una tarjeta de Wallet aparecerá en Balance. La IA de Atajos te monta el atajo."
            : "Cada pago con una tarjeta de Wallet aparecerá en Balance. Son 3 pasos."}
        </p>
      </div>

      {status.loading && !status.data && <LoadingTiles rows={3} />}
      {status.error && !status.data && <ErrorState error={status.error} onRetry={status.reload} />}

      {status.data && (
        <>
          <div className="b-seg" role="group" aria-label="Cómo montarlo">
            <button type="button" aria-pressed={mode === "ai"} onClick={() => setMode("ai")}>
              IA
            </button>
            <button type="button" aria-pressed={mode === "manual"} onClick={() => setMode("manual")}>
              A mano
            </button>
          </div>

          {confirmRegenerate && (
            <div className="b-tile" style={{ gap: 12 }} role="group" aria-label="¿Generar una clave nueva?">
              <p className="b-title" style={{ margin: 0 }}>
                ¿Generar una clave nueva?
              </p>
              <p className="b-sub" style={{ margin: 0 }}>
                La clave actual dejará de funcionar y tendrás que pegar la nueva en el Atajo.
              </p>
              <div style={{ display: "flex", gap: 8 }}>
                <button
                  type="button"
                  className="b-btn b-btn--secondary b-btn--sm"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmRegenerate(false)}
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  className="b-btn b-btn--destructive b-btn--sm"
                  style={{ flex: 1 }}
                  onClick={() => void create()}
                >
                  Generar nueva
                </button>
              </div>
            </div>
          )}

          {mode === "ai" ? (
            <>
              <Step n={1} title="Que la IA monte el atajo">
                <div className="stack" style={{ gap: 6 }}>
                  <Bullet>Abre Atajos en tu iPhone.</Bullet>
                  <Bullet>Pulsa «+» para crear un nuevo atajo.</Bullet>
                  <Bullet>Pégale el prompt y la IA lo hará por ti.</Bullet>
                </div>
                {usableToken ? (
                  <>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button
                        type="button"
                        className="b-btn b-btn--primary b-btn--sm"
                        onClick={() => void copy(aiPrompt(usableToken), "prompt")}
                      >
                        {copied === "prompt" ? "Prompt copiado" : "Copiar prompt"}
                      </button>
                      {openShortcuts}
                    </div>
                    <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      El prompt contiene tu clave: no lo compartas.
                    </p>
                  </>
                ) : active ? (
                  <>
                    <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      La clave no está guardada en este dispositivo. Crea una nueva para poder copiar el
                      prompt.
                    </p>
                    {newKeyButton}
                  </>
                ) : (
                  <>
                    <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      Crea una clave para que el prompt pueda apuntar tus pagos. Solo tú la tendrás.
                    </p>
                    {createButton}
                  </>
                )}
              </Step>
              <Step n={2} title="Paga con Wallet">
                {payStep}
              </Step>
            </>
          ) : (
            <>
              <Step n={1} title="Copia tu clave personal">
                {active ? (
                  <>
                    <div className="key-box">
                      <span className="key-box__text">bal_••••••{active.hint ?? ""}</span>
                      {usableToken ? (
                        <button
                          type="button"
                          className="b-btn b-btn--primary b-btn--sm"
                          onClick={() => void copy(usableToken, "key")}
                        >
                          {copied === "key" ? "Copiada" : "Copiar"}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="b-btn b-btn--primary b-btn--sm"
                          disabled={busy}
                          onClick={() => setConfirmRegenerate(true)}
                        >
                          Nueva clave
                        </button>
                      )}
                    </div>
                    {!usableToken && (
                      <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                        La clave no está guardada en este dispositivo. Crea una nueva para poder copiarla.
                      </p>
                    )}
                    <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      No la compartas: sirve para añadir pagos a tu cuenta.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="subhead" style={{ margin: 0, color: "var(--text-secondary)" }}>
                      Crea una clave para que el Atajo pueda apuntar tus pagos. Solo tú la tendrás.
                    </p>
                    {createButton}
                  </>
                )}
              </Step>
              <Step n={2} title="Móntalo en Atajos">
                <div className="stack" style={{ gap: 6 }}>
                  <Bullet>
                    En Atajos: Automatización → + → Transacción. Elige tus tarjetas y marca «Ejecutar
                    inmediatamente».
                  </Bullet>
                  <Bullet>
                    Nueva automatización en blanco → añade la acción «Obtener contenido de URL».
                  </Bullet>
                  <Bullet>
                    Toca «URL» y pega la dirección (botón de abajo). Toca › para ver más opciones.
                  </Bullet>
                  <Bullet>Método: POST.</Bullet>
                  <Bullet>
                    Cabeceras → Añadir nueva cabecera. Clave: X-Balance-Key. Texto: tu clave (botón Copiar del
                    paso 1).
                  </Bullet>
                  <Bullet>
                    Cuerpo de la solicitud: JSON, con tres campos que son la variable «Entrada del atajo» (la
                    transacción) con su propiedad:
                  </Bullet>
                  <Bullet indent>amount → el importe</Bullet>
                  <Bullet indent>merchant → el comercio</Bullet>
                  <Bullet indent>card → la tarjeta o pase</Bullet>
                  <Bullet>
                    Si falla con «Clave del Atajo no válida», vuelve a copiar y pegar la clave sin espacios.
                  </Bullet>
                </div>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className="b-btn b-btn--soft b-btn--sm"
                    onClick={() => void copy(endpoint, "url")}
                  >
                    {copied === "url" ? "Dirección copiada" : "Copiar dirección"}
                  </button>
                  {openShortcuts}
                </div>
              </Step>
              <Step n={3} title="Paga con Wallet">
                {payStep}
              </Step>
            </>
          )}

          {active && (
            <div className="b-tile" style={{ gap: 10 }}>
              <span className="b-eyebrow">Opciones</span>
              {(accounts.data?.accounts.length ?? 0) > 0 && (
                <div className="stack" style={{ gap: 6 }}>
                  <span className="subhead" style={{ fontWeight: 600 }}>
                    Cuenta de los pagos
                  </span>
                  <div className="select-face select-face--plain">
                    <span style={{ color: "var(--accent-text)" }}>
                      {accounts.data?.accounts.find((a) => a.id === active.accountId)?.name ??
                        "Automática (según la tarjeta)"}
                    </span>
                    <Icon name="updown" />
                    <select
                      className="select-native"
                      aria-label="Cuenta de los pagos"
                      value={active.accountId ?? ""}
                      onChange={(e) => void setAccount(e.target.value)}
                    >
                      <option value="">Automática (según la tarjeta)</option>
                      {accounts.data?.accounts.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                    Si el nombre de la tarjeta coincide con una cuenta (p. ej. «BBVA»), se usa esa.
                  </p>
                </div>
              )}
              <p className="footnote" style={{ margin: 0, color: "var(--text-secondary)" }}>
                {active.lastUsedAt
                  ? `Último pago recibido: ${when(active.lastUsedAt)}`
                  : "Todavía no ha llegado ningún pago."}
              </p>
              <DeleteBlock
                label="Desactivar el Atajo"
                confirmLabel="Desactivar"
                question="¿Desactivar el Atajo?"
                detail="Los pagos dejarán de apuntarse solos hasta que crees una clave nueva."
                busy={busy}
                onDelete={() => void revoke()}
              />
            </div>
          )}

          {error && (
            <span className="b-pill b-pill--expense" role="alert" style={{ alignSelf: "flex-start" }}>
              {error}
            </span>
          )}
          <button
            type="button"
            className="b-btn b-btn--secondary b-btn--block"
            style={{ marginTop: 6 }}
            onClick={() => navigate(-1)}
          >
            Hecho
          </button>
        </>
      )}
    </main>
  );
}
