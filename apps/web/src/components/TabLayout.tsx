import { NavLink, Outlet } from "react-router";
import { useSheet } from "../state/SheetContext";
import { Icon, type IconName } from "./Icon";

const TABS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: "/", label: "Principal", icon: "home", end: true },
  { to: "/movimientos", label: "Movimientos", icon: "moves" },
  { to: "/metas", label: "Metas", icon: "target" },
];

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
      <nav className="nav-bottom" aria-label="Principal">
        <div className="b-tabbar b-glass">
          {TABS.map((t) => (
            <NavLink key={t.to} to={t.to} end={t.end} className="b-tab" aria-label={t.label}>
              {({ isActive }) => (
                <span style={{ display: "contents" }} aria-current={isActive ? "page" : undefined}>
                  <Icon name={t.icon} size={26} />
                  {t.label}
                </span>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </>
  );
}
