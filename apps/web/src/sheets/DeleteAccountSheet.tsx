import { useState } from "react";
import { useNavigate } from "react-router";
import { Field } from "../components/Field";
import { Sheet } from "../components/Sheet";
import { api } from "../lib/api";
import { clearProfileCache, useProfile } from "../lib/useProfile";
import { useAuth } from "../state/AuthContext";
import { clearOnboarding } from "../state/onboarding";
import { clearPin } from "../state/pin";
import { useSheet } from "../state/SheetContext";

/** Eliminar la cuenta y todos sus datos. Para confirmar hay que escribir el nombre de usuario. */
export default function DeleteAccountSheet() {
  const { close } = useSheet();
  const { signOut } = useAuth();
  const navigate = useNavigate();
  const profile = useProfile();
  const username = profile?.username ?? "";
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const matches = username !== "" && typed.trim().toLowerCase() === username;

  async function remove() {
    setBusy(true);
    setError(null);
    try {
      await api("account.delete", { username: typed });
      await signOut();
      // El dispositivo queda como recién instalado.
      clearProfileCache();
      clearOnboarding();
      clearPin();
      try {
        localStorage.removeItem("balance.home.excludedAccounts");
        localStorage.removeItem("balance.shortcutKey");
      } catch {
        /* sin almacenamiento */
      }
      close();
      navigate("/bienvenida", { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se ha podido eliminar la cuenta.");
      setBusy(false);
    }
  }

  return (
    <Sheet title="Eliminar cuenta" onClose={close}>
      <div className="stack" style={{ gap: 16 }}>
        <div className="b-tile" style={{ gap: 8 }}>
          <p className="b-title" style={{ margin: 0 }}>
            Esto no se puede deshacer
          </p>
          <p className="b-sub" style={{ margin: 0 }}>
            Se borrarán para siempre tu usuario y todos tus datos: cuentas, movimientos, gastos fijos, metas y
            la clave del Atajo. No hay copia de seguridad para recuperarlos.
          </p>
        </div>
        <Field
          label={`Para confirmar, escribe tu nombre de usuario: ${username}`}
          value={typed}
          placeholder={username}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          onChange={(e) => setTyped(e.target.value)}
        />
        {error && (
          <p className="footnote" role="alert" style={{ margin: 0, color: "var(--expense)" }}>
            {error}
          </p>
        )}
        <button
          type="button"
          className="b-btn b-btn--destructive b-btn--block"
          disabled={!matches || busy}
          onClick={() => void remove()}
        >
          {busy ? "Eliminando…" : "Eliminar mi cuenta para siempre"}
        </button>
      </div>
    </Sheet>
  );
}
