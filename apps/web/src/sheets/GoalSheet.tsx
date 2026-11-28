import { useEffect, useState } from "react";
import { AccountSelect } from "../components/AccountSelect";
import { DeleteBlock } from "../components/DeleteBlock";
import { DurationField } from "../components/DurationField";
import { Field } from "../components/Field";
import { Sheet } from "../components/Sheet";
import { TileMoneyField } from "../components/TileMoneyField";
import { api } from "../lib/api";
import { monthName, monthOf, parseDate, shortDate } from "../lib/dates";
import { euroRound } from "../lib/goals";
import { formatEuro, parseEuro } from "../lib/money";
import { parseDuration } from "../lib/timeUnit";
import type { Balances, GoalPlan, GoalPreview, Goals, TimeUnit } from "../lib/types";
import { useApi } from "../lib/useApi";
import { useData } from "../state/DataContext";
import { useSheet } from "../state/SheetContext";

const cents = (c: number) => (c / 100).toFixed(2).replace(".", ",");

export default function GoalSheet({ id }: { id?: string }) {
  const { close } = useSheet();
  const goals = useApi<Goals>("goals.list");
  const accounts = useApi<Balances>("accounts.list");
  const editing = id ? goals.data?.goals.find((g) => g.id === id) : undefined;
  const loading = Boolean(id) && !editing && !goals.error;
  return (
    <Sheet title={id ? "Editar meta" : "Nueva meta"} onClose={close}>
      {loading ? (
        <p className="b-sub" role="status">
          Cargando…
        </p>
      ) : (
        <GoalForm
          key={editing?.id ?? "new"}
          id={id}
          editing={editing}
          accounts={accounts.data?.accounts ?? []}
        />
      )}
    </Sheet>
  );
}

function GoalForm({
  id,
  editing,
  accounts,
}: {
  id?: string;
  editing?: GoalPlan;
  accounts: Balances["accounts"];
}) {
  const { close } = useSheet();
  const { invalidate } = useData();
  // Al editar se rellena con el tiempo que le queda: en meses, o en días si es menos de un mes.
  const initialUnit: TimeUnit = editing?.short && editing.daysLeft ? "day" : "month";
  const initialDuration = editing
    ? String(Math.max(1, editing.short && editing.daysLeft ? editing.daysLeft : editing.months))
    : "6";
  const [name, setName] = useState(editing?.name ?? "");
  const [target, setTarget] = useState(editing ? cents(editing.target) : "");
  const [saved, setSaved] = useState(editing ? cents(editing.saved) : "");
  const [durationText, setDurationText] = useState(initialDuration);
  const [unit, setUnit] = useState<TimeUnit>(initialUnit);
  const [accountId, setAccountId] = useState(editing?.accountId ?? "");
  const [previewData, setPreviewData] = useState<{ key: string; value: GoalPreview } | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const targetCents = parseEuro(target);
  const savedCents = saved.trim() === "" ? 0 : (parseEuro(saved) ?? 0);
  const dur = parseDuration(unit, durationText);
  const duration = "value" in dur ? dur.value : null;
  const durationChanged = durationText !== initialDuration || unit !== initialUnit;

  // Cálculo en vivo: una pausa corta tras escribir y se pide al servidor.
  const previewKey = `${targetCents}-${savedCents}-${duration}-${unit}`;
  useEffect(() => {
    if (!targetCents || targetCents <= 0 || duration === null) return;
    let alive = true;
    const t = setTimeout(() => {
      api<GoalPreview>("goals.preview", {
        target: targetCents,
        saved: savedCents,
        durationAmount: duration,
        durationUnit: unit,
      }).then(
        (value) => alive && setPreviewData({ key: previewKey, value }),
        () => undefined,
      );
    }, 250);
    return () => {
      alive = false;
      clearTimeout(t);
    };
  }, [targetCents, savedCents, duration, unit, previewKey]);
  const preview = previewData?.key === previewKey ? previewData.value : null;

  async function save() {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = "Ponle un nombre a la meta";
    if (!targetCents || targetCents <= 0) e.target = "Escribe cuánto cuesta";
    if (saved.trim() !== "" && parseEuro(saved) === null) e.saved = "Importe no válido";
    if ("error" in dur) e.duration = dur.error;
    setErrors(e);
    if (Object.keys(e).length > 0 || !targetCents || duration === null) return;
    setBusy(true);
    const params: Record<string, unknown> = {
      name: name.trim(),
      target: targetCents,
      saved: savedCents,
      accountId: accountId || null,
    };
    try {
      if (id) {
        params.id = id;
        // El plazo solo se cambia si se ha tocado: así no se pierde el aviso de «vas con retraso» al editar otra cosa.
        if (durationChanged) {
          params.durationAmount = duration;
          params.durationUnit = unit;
        }
        await api("goals.update", params);
      } else {
        params.durationAmount = duration;
        params.durationUnit = unit;
        await api("goals.create", params);
      }
      invalidate();
      close();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "No se ha podido guardar." });
      setBusy(false);
    }
  }

  async function remove() {
    if (!id) return;
    setBusy(true);
    try {
      await api("goals.delete", { id });
      invalidate();
      close();
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : "No se ha podido borrar." });
      setBusy(false);
    }
  }

  const missing = Math.max(0, (targetCents ?? 0) - savedCents);

  return (
    <div className="stack" style={{ gap: 16 }}>
      <Field
        label="¿Qué quieres conseguir?"
        value={name}
        placeholder="PS5, viaje a Japón…"
        error={errors.name}
        onChange={(e) => setName(e.target.value)}
      />
      <div className="b-grid">
        <TileMoneyField label="Cuesta" value={target} onChange={setTarget} error={errors.target} />
        <TileMoneyField label="Ya tienes" value={saved} onChange={setSaved} error={errors.saved} />
      </div>
      <DurationField
        label="¿En cuánto tiempo?"
        amount={durationText}
        unit={unit}
        onAmount={setDurationText}
        onUnit={setUnit}
        error={errors.duration}
      />

      {(targetCents ?? 0) <= 0 ? (
        <p className="b-sub" style={{ margin: 0, paddingInline: 4 }}>
          Escribe cuánto cuesta y te diremos cuánto apartar al mes.
        </p>
      ) : duration === null ? (
        <p className="b-sub" style={{ margin: 0, paddingInline: 4 }}>
          Escribe en cuánto tiempo la quieres y te diremos cuánto apartar.
        </p>
      ) : (
        <div className="b-tile b-tile--accent" style={{ padding: 18, gap: 4 }} aria-live="polite">
          {missing === 0 ? (
            <>
              <span className="b-big" style={{ fontSize: 28 }}>
                ¡Ya la tienes!
              </span>
              <span className="subhead" style={{ fontWeight: 600 }}>
                Con lo que llevas ahorrado, ya cubres esta meta.
              </span>
            </>
          ) : preview ? (
            <>
              <span className="b-eyebrow">Te faltan {euroRound(missing)}. Aparta</span>
              {preview.short ? (
                <>
                  <span className="b-big" style={{ fontSize: 36 }}>
                    {formatEuro(preview.monthly, { round: true })}
                  </span>
                  <span className="subhead" style={{ fontWeight: 600 }}>
                    antes del {shortDate(preview.deadline)} de {parseDate(preview.deadline).y}
                  </span>
                </>
              ) : (
                <>
                  <span className="b-big" style={{ fontSize: 36 }}>
                    {formatEuro(preview.monthly, { round: true })} al mes
                  </span>
                  <span className="subhead" style={{ fontWeight: 600 }}>
                    y la tendrás en {monthName(monthOf(preview.deadline)).toLowerCase()} de{" "}
                    {parseDate(preview.deadline).y}
                  </span>
                </>
              )}
            </>
          ) : (
            <span className="subhead" style={{ fontWeight: 600 }}>
              Calculando…
            </span>
          )}
        </div>
      )}

      {accounts.length > 0 && (
        <div className="stack" style={{ gap: 4 }}>
          <AccountSelect
            label="Cuenta donde guardas este dinero (opcional)"
            value={accountId}
            accounts={accounts}
            onChange={setAccountId}
            allowNone
          />
          <p className="footnote" style={{ margin: 0, paddingLeft: 4, color: "var(--text-secondary)" }}>
            Es la cuenta de destino por defecto cuando aportas a esta meta.
          </p>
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
        disabled={busy}
        onClick={() => void save()}
      >
        {busy ? "Guardando…" : "Guardar"}
      </button>
      {id && (
        <DeleteBlock
          label="Borrar meta"
          question="¿Borrar esta meta?"
          detail="Se borrará la meta y su progreso. No se puede deshacer."
          busy={busy}
          onDelete={() => void remove()}
        />
      )}
    </div>
  );
}
