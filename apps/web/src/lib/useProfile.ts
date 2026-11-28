import { useEffect, useSyncExternalStore } from "react";
import { fixtureProfile, fixturesOn } from "./fixtures";
import { supabase } from "./supabase";

export interface Profile {
  name: string;
  username: string;
  email: string;
}

// El perfil (nombre, usuario y correo: lo único que no va cifrado) se pide una vez y se comparte entre pantallas.
let cache: Profile | null = import.meta.env.DEV && fixturesOn ? fixtureProfile : null;
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const emit = () => listeners.forEach((l) => l());

async function loadProfile(): Promise<void> {
  const { data } = await supabase.from("profiles").select("name, username, email").maybeSingle();
  if (data) {
    cache = data as Profile;
    emit();
  }
}

export function useProfile(): Profile | null {
  const profile = useSyncExternalStore(subscribe, () => cache);
  useEffect(() => {
    if (!cache) void loadProfile();
  }, []);
  return profile;
}

/** Guarda el perfil tras editarlo, para que todas las pantallas lo vean al momento. */
export function setProfileCache(p: Profile): void {
  cache = p;
  emit();
}

export function clearProfileCache(): void {
  cache = null;
  emit();
}
