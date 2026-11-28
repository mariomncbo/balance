import { useEffect } from "react";
import { useSheet } from "../state/SheetContext";
import { Icon } from "./Icon";

/** Menú del «+»: como el menú nativo de iOS, se abre junto al botón, arriba a la izquierda. */
export function AddMenu() {
  const { open, close } = useSheet();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [close]);

  return (
    <div className="sheet-layer menu-layer">
      <button type="button" className="menu-scrim" aria-label="Cerrar menú" tabIndex={-1} onClick={close} />
      <div className="b-popmenu b-glass" role="menu" aria-label="Añadir movimiento">
        <button type="button" role="menuitem" onClick={() => open({ kind: "movement", mode: "mano" })}>
          <Icon name="pencil" size={20} />A mano
        </button>
        <button type="button" role="menuitem" disabled aria-disabled="true">
          <Icon name="spark" size={20} />
          IA<span className="b-pill b-pill--accent menu-soon">Pronto</span>
        </button>
        <button type="button" role="menuitem" disabled aria-disabled="true">
          <Icon name="camera" size={20} />
          Escaneo<span className="b-pill b-pill--accent menu-soon">Pronto</span>
        </button>
      </div>
    </div>
  );
}
