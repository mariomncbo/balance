import { useSyncExternalStore } from "react";

// Cuentas que NO suman en el saldo total de Principal: preferencia local de este dispositivo
// (como `home.excludedAccounts` en iOS).
const KEY = "balance.home.excludedAccounts";
const EVENT = "balance:excluded-accounts";

function read(): string {
  try {
    return localStorage.getItem(KEY) ?? "";
  } catch {
    return "";
  }
}

export function toggleExcluded(id: string): void {
  const set = new Set(read().split(",").filter(Boolean));
  if (set.has(id)) set.delete(id);
  else set.add(id);
  try {
    localStorage.setItem(KEY, [...set].sort().join(","));
  } catch {
    /* sin almacenamiento: la preferencia no se guarda */
  }
  window.dispatchEvent(new Event(EVENT));
}

function subscribe(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Texto crudo (ids separados por comas); estable entre renders para useSyncExternalStore. */
export function useExcludedRaw(): string {
  return useSyncExternalStore(subscribe, read, () => "");
}

export function parseExcluded(raw: string): Set<string> {
  return new Set(raw.split(",").filter(Boolean));
}
