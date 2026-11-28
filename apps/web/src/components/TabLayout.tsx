import { NavLink, Outlet } from "react-router";
import { useSheet } from "../state/SheetContext";
import { Icon } from "./Icon";
import { TabBar } from "./TabBar";

/**
 * Marco de las tres pestañas, como en iOS: arriba el «+» (menú) a la izquierda y la cápsula con Asistente y
 * Ajustes a la derecha; abajo la barra de cristal centrada con las tres pestañas.
 */
export function TabLayout() {
  const { open } = useSheet();
  return (
    <>
      <div className="nav-top">
        <button
          type="button"
          className="b-glass-btn b-glass"
          aria-label="Añadir movimiento"
          aria-haspopup="menu"
          onClick={() => open({ kind: "menu" })}
        >
          <Icon name="plus" size={22} />
        </button>
        <div className="b-capsule b-glass">
          <NavLink to="/chat" aria-label="Asistente de IA">
            <Icon name="spark" size={22} />
          </NavLink>
          <NavLink to="/ajustes" aria-label="Ajustes">
            <Icon name="settings" size={22} />
          </NavLink>
        </div>
      </div>
      <Outlet />
      <TabBar />
    </>
  );
}

/** Pantallas de detalle (informe, ajustes, cuenta…): sin botones de arriba, pero con la barra de pestañas. */
export function DetailLayout() {
  return (
    <div className="has-tabbar">
      <Outlet />
      <TabBar />
    </div>
  );
}
