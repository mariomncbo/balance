import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { Header } from "../components/Header";
import { Icon, type IconName } from "../components/Icon";
import { clearProfileCache, useProfile } from "../lib/useProfile";
import { useAuth } from "../state/AuthContext";
import { useSheet } from "../state/SheetContext";
import { useLock } from "../state/LockContext";
import {
  biometricLabel,
  biometricsAvailable,
  disableFaceId,
  enableFaceId,
  faceIdEnabled,
} from "../state/biometrics";
import { clearPin, hasPin } from "../state/pin";
import { useTheme } from "../state/ThemeContext";
import type { ThemeChoice } from "../state/theme";

const MODES: { id: ThemeChoice; label: string; icon: IconName }[] = [
  { id: "system", label: "Sistema", icon: "gear" },
  { id: "light", label: "Claro", icon: "sun" },
  { id: "dark", label: "Oscuro", icon: "moon" },
];

export default function Settings() {
  const navigate = useNavigate();
  const profile = useProfile();
  const { choice, setChoice } = useTheme();
  const { signOut } = useAuth();
  const { lock } = useLock();
  const { open } = useSheet();
  const [pinOn, setPinOn] = useState(hasPin());
  const [faceOn, setFaceOn] = useState(faceIdEnabled);
  const [bioOk, setBioOk] = useState<boolean | null>(null);
  const [faceBusy, setFaceBusy] = useState(false);
  const bioName = bioOk ? biometricLabel() : "Face ID";

  useEffect(() => {
    let alive = true;
    void biometricsAvailable().then((v) => {
      if (alive) setBioOk(v);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function toggleFaceId() {
    if (faceBusy) return;
    if (faceOn) {
      disableFaceId();
      setFaceOn(false);
      return;
    }
    setFaceBusy(true);
    const ok = await enableFaceId(profile?.username ?? profile?.email ?? "");
    setFaceBusy(false);
    setFaceOn(ok);
  }

  async function logout() {
    clearProfileCache();
    await signOut();
    navigate("/bienvenida", { replace: true });
  }

  return (
    <main className="b-screen" style={{ gap: 14 }}>
      <Header title="Ajustes" />
      <div className="stack" style={{ gap: 10 }}>
        <button
          type="button"
          className="b-tile tile-btn"
          style={{ flexDirection: "row", alignItems: "center", gap: 14, padding: 16 }}
          aria-label="Editar perfil: nombre y nombre de usuario"
          onClick={() => open({ kind: "profile" })}
        >
          <span
            className="b-avatar"
            style={{
              width: 52,
              height: 52,
              background: "var(--accent)",
              color: "var(--on-accent)",
              fontSize: 22,
              fontWeight: 800,
            }}
            aria-hidden="true"
          >
            {profile?.name.charAt(0).toUpperCase() ?? ""}
          </span>
          <div style={{ minWidth: 0, flexGrow: 1 }}>
            <p className="b-title" style={{ fontSize: 19, fontWeight: 800, margin: 0 }}>
              {profile?.name ?? " "}
            </p>
            <p
              className="b-sub"
              style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", margin: 0 }}
            >
              {profile ? `@${profile.username} · ${profile.email}` : " "}
            </p>
          </div>
          <Icon name="chevron" size={18} />
        </button>

        <div className="b-tile" style={{ gap: 10 }} role="group" aria-labelledby="apariencia">
          <span className="b-eyebrow" id="apariencia">
            Apariencia
          </span>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: 8 }}>
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                aria-pressed={choice === m.id}
                onClick={() => setChoice(m.id)}
                style={{
                  border: 0,
                  borderRadius: 18,
                  padding: "12px 8px",
                  minHeight: 68.2,
                  alignContent: "center",
                  display: "grid",
                  justifyItems: "center",
                  gap: 6,
                  font: "600 14px/18px var(--font-sans)",
                  background: choice === m.id ? "var(--accent)" : "var(--bg)",
                  color: choice === m.id ? "var(--on-accent)" : "var(--text)",
                }}
              >
                <Icon name={m.icon} size={18} />
                {m.label}
              </button>
            ))}
          </div>
        </div>

        <div className="b-grid">
          <div className="b-tile" style={{ gap: 6 }}>
            <span className="b-avatar b-avatar--accent">
              <Icon name="lock" size={18} />
            </span>
            <span className="b-title" style={{ marginTop: 4 }}>
              Código
            </span>
            <span
              className="footnote"
              style={{ color: pinOn ? "var(--income)" : "var(--text-secondary)", fontWeight: 700 }}
            >
              {pinOn ? "Activado" : "Desactivado"}
            </span>
            <div className="stack" style={{ gap: 4, marginTop: 4 }}>
              <Link
                to="/pin/crear"
                className="footnote"
                style={{ color: "var(--accent-text)", fontWeight: 700 }}
              >
                {pinOn ? "Cambiar" : "Activar"}
              </Link>
              {pinOn && (
                <>
                  <button
                    type="button"
                    className="footnote"
                    style={{
                      color: "var(--accent-text)",
                      fontWeight: 700,
                      background: "none",
                      border: 0,
                      textAlign: "left",
                      padding: 0,
                    }}
                    onClick={() => lock()}
                  >
                    Bloquear ahora
                  </button>
                  <button
                    type="button"
                    className="footnote"
                    style={{
                      color: "var(--expense)",
                      fontWeight: 700,
                      background: "none",
                      border: 0,
                      textAlign: "left",
                      padding: 0,
                    }}
                    onClick={() => {
                      clearPin();
                      setPinOn(false);
                      setFaceOn(false);
                    }}
                  >
                    Quitar
                  </button>
                </>
              )}
            </div>
          </div>
          <div className="b-tile" style={{ gap: 6 }}>
            <span className="b-avatar b-avatar--accent">
              <Icon name="faceid" size={18} />
            </span>
            <span className="b-title" style={{ marginTop: 4 }}>
              {bioName}
            </span>
            {pinOn && bioOk ? (
              <>
                <button
                  type="button"
                  className="b-switch"
                  role="switch"
                  aria-checked={faceOn}
                  aria-label={bioName}
                  disabled={faceBusy}
                  onClick={() => void toggleFaceId()}
                  style={{ marginTop: 2 }}
                >
                  <span className="b-switch__knob" />
                </button>
                <span
                  className="footnote"
                  style={{ color: faceOn ? "var(--income)" : "var(--text-secondary)", fontWeight: 700 }}
                >
                  {faceOn ? "Activado" : "Desactivado"}
                </span>
              </>
            ) : (
              bioOk !== null && (
                <span className="footnote" style={{ color: "var(--text-secondary)" }}>
                  {bioOk ? "Primero activa el código" : "No disponible en este dispositivo"}
                </span>
              )
            )}
          </div>
        </div>

        <Link
          to="/atajo"
          className="b-tile b-tile--soft"
          style={{ flexDirection: "row", alignItems: "center", gap: 12, padding: 16 }}
        >
          <span className="b-avatar" style={{ background: "var(--accent)", color: "var(--on-accent)" }}>
            <Icon name="bolt" size={18} />
          </span>
          <div style={{ flexGrow: 1 }}>
            <p className="b-title" style={{ fontSize: 16 }}>
              ¿Cómo hacer registro automático de pagos?
            </p>
            <p className="footnote" style={{ margin: 0, color: "var(--accent-text)", fontWeight: 600 }}>
              Guía del Atajo de iPhone
            </p>
          </div>
          <Icon name="chevron" />
        </Link>
      </div>
      <button
        type="button"
        className="b-btn b-btn--secondary b-btn--block"
        style={{ color: "var(--expense)", marginTop: 12 }}
        onClick={() => void logout()}
      >
        Cerrar sesión
      </button>
      <button
        type="button"
        className="b-btn b-btn--link danger-link"
        onClick={() => open({ kind: "deleteAccount" })}
      >
        Eliminar cuenta
      </button>
    </main>
  );
}
