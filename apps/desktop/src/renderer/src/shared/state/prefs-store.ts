import type { Prefs } from "@pond/schema";
import { Store } from "@tanstack/store";

export interface PrefsState {
  readonly value: Prefs | null;
}

export const prefsStore = new Store<PrefsState>({ value: null });

export function getPrefsSnapshot(): Prefs | null {
  return prefsStore.state.value;
}

export function subscribePrefsSnapshot(listener: () => void): () => void {
  const subscription = prefsStore.subscribe(listener);
  return () => subscription.unsubscribe();
}
