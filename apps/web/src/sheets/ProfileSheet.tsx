import { useState } from "react";
import { Field } from "../components/Field";
import { Sheet } from "../components/Sheet";
import { api, ApiError } from "../lib/api";
import { setProfileCache, useProfile } from "../lib/useProfile";
import { useSheet } from "../state/SheetContext";

/** Editar el nombre y el nombre de usuario. El correo no se cambia aquí. */
export default function ProfileSheet() {
  const { close } = useSheet();
  const profile = useProfile();
  const [name, setName] = useState(profile?.name ?? "");
  const [username, setUsername] = useState(profile?.username ?? "");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const cleanName = name.trim();
  const changed = cleanName !== profile?.name || username !== profile?.username;

  async function save() {
    const e: Record<string, string> = {};
    if (!cleanName) e.name = "Escribe tu nombre";
    if (!/^[a-z0-9._]{3,30}$/.test(username))
      e.username = "De 3 a 30 caracteres: minúsculas, números, puntos o guiones bajos";
    setErrors(e);
    if (Object.keys(e).length > 0 || !profile) return;
    setBusy(true);
    try {
      await api("profile.update", { name: cleanName, username });
      setProfileCache({ ...profile, name: cleanName, username });
      close();
    } catch (err) {
      const message = err instanceof Error ? err.message : "No se ha podido guardar.";
      setErrors(err instanceof ApiError && err.status === 409 ? { username: message } : { form: message });
      setBusy(false);
    }
  }

  return (
    <Sheet title="Editar perfil" onClose={close}>
      <div className="stack" style={{ gap: 16 }}>
        <Field
          label="Nombre"
          value={name}
          placeholder="Mario"
          autoComplete="given-name"
          error={errors.name}
          onChange={(e) => setName(e.target.value)}
        />
        <Field
          label="Nombre de usuario"
          value={username}
          placeholder="mario"
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          error={errors.username}
          help="De 3 a 30 caracteres: letras minúsculas, números, puntos o guiones bajos. Entras con él o con tu correo."
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
        />
        {profile?.email && (
          <div className="stack" style={{ gap: 4 }}>
            <span className="b-eyebrow" style={{ paddingLeft: 4 }}>
              Correo
            </span>
            <span className="b-sub" style={{ paddingLeft: 4 }}>
              {profile.email}
            </span>
          </div>
        )}
        {errors.form && (
          <p className="footnote" role="alert" style={{ margin: 0, color: "var(--expense)" }}>
            {errors.form}
          </p>
        )}
        <button
          type="button"
          className="b-btn b-btn--primary b-btn--block"
          disabled={busy || !changed}
          onClick={() => void save()}
        >
          {busy ? "Guardando…" : "Guardar"}
        </button>
      </div>
    </Sheet>
  );
}
