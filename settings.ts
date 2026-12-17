// Per-phone preferences, stored on the device. Only call these from effects or event handlers.
import { useEffect, useState } from "react";

export interface WildGuardSettings {
  alertsEnabled: boolean;
  alarmSeconds: number;
  vibrate: boolean;
  notifications: boolean;
}

export const DEFAULT_SETTINGS: WildGuardSettings = {
  alertsEnabled: true,
  alarmSeconds: 60,
  vibrate: true,
  notifications: true,
};

const KEY = "wildguard.settings";
const EVENT = "wildguard-settings";
export const CAMERA_ID_KEY = "wildguard.cameraId";
export const RECEIVER_ID_KEY = "wildguard.receiverId";

export function loadSettings(): WildGuardSettings {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_SETTINGS, ...JSON.parse(raw) } : DEFAULT_SETTINGS;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(patch: Partial<WildGuardSettings>) {
  const next = { ...loadSettings(), ...patch };
  localStorage.setItem(KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(EVENT));
  return next;
}

export function useSettings() {
  const [settings, setSettings] = useState<WildGuardSettings>(DEFAULT_SETTINGS);
  useEffect(() => {
    const sync = () => setSettings(loadSettings());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return [settings, (patch: Partial<WildGuardSettings>) => setSettings(saveSettings(patch))] as const;
}

export function useStoredId(key: string) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    setId(localStorage.getItem(key));
  }, [key]);
  const update = (value: string | null) => {
    if (value) localStorage.setItem(key, value);
    else localStorage.removeItem(key);
    setId(value);
  };
  return [id, update] as const;
}
