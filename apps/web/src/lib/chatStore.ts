import { useSyncExternalStore } from "react";

// La conversación del asistente vive solo en memoria (como en iOS): dura mientras la app está abierta y
// nunca se guarda en el servidor.

export interface ChatProposal {
  accountId?: string;
  amount?: number;
  concept?: string;
  category?: string;
  date?: string;
  name?: string;
  target?: number;
  durationAmount?: number;
  durationUnit?: string;
}
export type CardState = "pending" | "saving" | "done" | "discarded";
export interface ChatMessage {
  id: string;
  role: "user" | "bot";
  text: string;
  route?: string;
  action?: string;
  proposal?: ChatProposal;
  card: CardState;
  isError?: boolean;
  /** La contestó la IA: sus seguimientos también los contesta la IA. */
  ai?: boolean;
}

let messages: ChatMessage[] = [];
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  return () => void listeners.delete(cb);
};
const emit = () => listeners.forEach((l) => l());

export const useChat = (): ChatMessage[] => useSyncExternalStore(subscribe, () => messages);
export const getChat = (): ChatMessage[] => messages;

export function addMessage(m: Omit<ChatMessage, "id" | "card"> & { card?: CardState }): void {
  messages = [...messages, { card: "pending", ...m, id: crypto.randomUUID() }];
  emit();
}
export function updateMessage(id: string, change: Partial<ChatMessage>): void {
  messages = messages.map((m) => (m.id === id ? { ...m, ...change } : m));
  emit();
}
export function clearChat(): void {
  messages = [];
  emit();
}
