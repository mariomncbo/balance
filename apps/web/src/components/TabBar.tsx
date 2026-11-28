import { useEffect, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router";
import { Icon, type IconName } from "./Icon";

const TABS: { to: string; label: string; icon: IconName }[] = [
  { to: "/", label: "Principal", icon: "home" },
  { to: "/movimientos", label: "Movimientos", icon: "moves" },
  { to: "/metas", label: "Metas", icon: "target" },
];

// Cada pestaña de iOS tiene su propia pila: al entrar en un detalle sigue marcada la pestaña de origen.
let lastTab = "/";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const getLastTab = () => lastTab;
function rememberTab(to: string) {
  if (to === lastTab) return;
  lastTab = to;
  listeners.forEach((l) => l());
}
const isTabPath = (p: string) => TABS.some((t) => t.to === p);

/** Barra de pestañas de cristal, flotante y centrada. Se mantiene en las pantallas de detalle. */
export function TabBar() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const remembered = useSyncExternalStore(subscribe, getLastTab);
  useEffect(() => {
    if (isTabPath(pathname)) rememberTab(pathname);
  }, [pathname]);
  const active = isTabPath(pathname) ? pathname : remembered;
  return (
    <nav className="nav-bottom" aria-label="Principal">
      <div className="b-tabbar b-glass">
        {TABS.map((t) => (
          <button
            key={t.to}
            type="button"
            className={`b-tab${active === t.to ? " active" : ""}`}
            aria-label={t.label}
            aria-current={pathname === t.to ? "page" : undefined}
            onClick={() => navigate(t.to)}
          >
            <Icon name={t.icon} size={26} />
            {t.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
