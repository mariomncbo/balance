import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { BackButton } from "../components/Header";
import { Icon } from "../components/Icon";
import { api, ApiError } from "../lib/api";
import { confirmUrl } from "../lib/authLinks";
import { clearPendingEmail, getPendingEmail } from "../lib/pending";
import { supabase } from "../lib/supabase";
import { useAuth } from "../state/AuthContext";
import { useData } from "../state/DataContext";
import { clearOnboarding, isEmptyOnboarding, readOnboarding, toImportParams } from "../state/onboarding";

const RESEND_SECONDS = 60;
const LINK_ERROR =
  "No se ha podido confirmar la cuenta. Abre el enlace en el mismo navegador donde te registraste o pide otro correo.";

/**
 * «Revisa tu correo»: el correo trae un enlace. Al tocarlo se abre Balance, se confirma la cuenta (aquí, en
 * `/confirmar`) y se pasa solo a crear el código de acceso.
 */
export default function Verify() {
  const navigate = useNavigate();
  const { invalidate } = useData();
  const { session } = useAuth();
  const location = useLocation();
  const email = (location.state as { email?: string } | null)?.email ?? getPendingEmail();
  const [params] = useState(() => new URLSearchParams(location.search));
  const hasCode = params.has("code");
  const [error, setError] = useState<string | null>(params.get("error_description") ? LINK_ERROR : null);
  const [wait, setWait] = useState(RESEND_SECONDS);
  const [resent, setResent] = useState(false);
  const finishing = useRef(false);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  // Con sesión, la cuenta ya está confirmada: se sube lo del onboarding y se sigue con el código de acceso.
  const finish = useCallback(async () => {
    const data = readOnboarding();
    if (!isEmptyOnboarding(data)) {
      try {
        await api("onboarding.import", toImportParams(data));
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) {
          setError(
            "Tu correo está confirmado, pero no se han podido guardar los datos del inicio. Se guardarán en cuanto vuelvas a intentarlo.",
          );
          finishing.current = false;
          return;
        }
      }
    }
    clearOnboarding();
    clearPendingEmail();
    invalidate();
    navigate("/pin/crear", { replace: true });
  }, [invalidate, navigate]);

  useEffect(() => {
    if (!session || finishing.current) return;
    finishing.current = true;
    void finish();
  }, [session, finish]);

  // Llegó con el código del enlace pero no hay sesión: casi siempre es otro navegador o un enlace ya usado.
  useEffect(() => {
    if (!hasCode || session) return;
    const t = setTimeout(() => setError(LINK_ERROR), 6000);
    return () => clearTimeout(t);
  }, [hasCode, session]);

  async function resend() {
    if (!email || wait > 0) return;
    setError(null);
    const { error: err } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: confirmUrl() },
    });
    if (err) return setError("No se ha podido reenviar el correo. Espera un momento e inténtalo de nuevo.");
    setResent(true);
    setWait(RESEND_SECONDS);
  }

  // Abrió el enlace: se está confirmando.
  if ((hasCode || session) && !error) {
    return (
      <main className="screen-center" role="status" aria-live="polite">
        <div className="stack" style={{ gap: 12, alignItems: "center" }}>
          <span className="chat-spinner" aria-hidden="true" style={{ width: 28, height: 28 }} />
          <p className="b-title" style={{ margin: 0 }}>
            Confirmando tu cuenta…
          </p>
        </div>
      </main>
    );
  }

  if (!email) {
    return (
      <main className="b-screen">
        <div className="b-empty">
          <p className="b-title">No sabemos qué correo verificar</p>
          {error && (
            <p className="footnote" role="alert" style={{ color: "var(--expense)", margin: 0 }}>
              {error}
            </p>
          )}
          <Link to="/registro" className="b-btn b-btn--primary">
            Crear cuenta
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="b-screen" style={{ gap: 24 }}>
      <div>
        <BackButton to="/registro" />
      </div>
      <div className="b-tile b-tile--soft" style={{ alignItems: "flex-start", gap: 14, padding: 20 }}>
        <span
          className="b-avatar"
          style={{ width: 52, height: 52, background: "var(--accent)", color: "var(--on-accent)" }}
        >
          <Icon name="mail" size={23} />
        </span>
        <h1 style={{ margin: 0, fontSize: 26, fontWeight: 800, letterSpacing: "-0.5px", lineHeight: 1.196 }}>
          Revisa tu correo
        </h1>
        <p className="subhead" style={{ margin: 0, color: "var(--accent-text)" }}>
          Te hemos enviado un enlace a <strong>{email}</strong>. Tócalo desde este dispositivo para confirmar
          tu cuenta.
        </p>
      </div>
      <div className="b-tile" style={{ gap: 10 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span className="b-avatar b-avatar--accent">
            <Icon name="tray" size={18} />
          </span>
          <p className="subhead" style={{ margin: 0, color: "var(--text-secondary)" }}>
            Si no lo ves, mira en la carpeta de spam. El enlace funciona una sola vez.
          </p>
        </div>
      </div>
      {error && (
        <span className="b-pill b-pill--expense" role="alert" style={{ alignSelf: "flex-start" }}>
          {error}
        </span>
      )}
      {resent && !error && (
        <p className="footnote" role="status" style={{ margin: 0, color: "var(--text-secondary)" }}>
          Correo enviado de nuevo.
        </p>
      )}
      <div style={{ display: "flex", gap: 8, justifyContent: "center" }}>
        <button type="button" className="pill-btn" disabled={wait > 0} onClick={() => void resend()}>
          {wait > 0 ? `Reenviar en 0:${String(wait).padStart(2, "0")}` : "Reenviar correo"}
        </button>
        <Link to="/registro" className="pill-btn">
          Cambiar el correo
        </Link>
      </div>
      <div className="b-spacer" />
      <div className="b-actions">
        <a href="message://" className="b-btn b-btn--primary b-btn--block">
          Abrir la app de Correo
        </a>
      </div>
    </main>
  );
}
