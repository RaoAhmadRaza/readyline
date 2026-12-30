// Each learner's own settings from the Account page (screen 23). In memory until Supabase. Server only.
import "server-only";
import type { Settings } from "@/components/account/types";

const DEFAULTS: Settings = { extraTime: 0, textSize: "normal", lessMovement: false };

const holder = globalThis as typeof globalThis & { __rlSettings?: Map<string, Settings> };
const settings = (holder.__rlSettings ??= new Map());

export const settingsOf = (accountId: string): Settings => settings.get(accountId) ?? DEFAULTS;

export function saveSettings(accountId: string, change: Partial<Settings>) {
  settings.set(accountId, { ...settingsOf(accountId), ...change });
}

export const forgetSettings = (accountId: string) => settings.delete(accountId);
