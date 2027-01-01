'use client';

import { useSyncExternalStore } from 'react';

const eventName = 'myrecipes-storage';
const memory = new Map<string, string>();

function subscribe(callback: () => void) {
  window.addEventListener(eventName, callback);
  window.addEventListener('storage', callback);
  return () => {
    window.removeEventListener(eventName, callback);
    window.removeEventListener('storage', callback);
  };
}

export function readLocalPreference(key: string) {
  const fallback = memory.get(key);
  if (fallback !== undefined) return fallback;
  try {
    return localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

export function writeLocalPreference(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
  window.dispatchEvent(new Event(eventName));
}

export function useLocalValue(key: string) {
  return useSyncExternalStore(subscribe, () => readLocalPreference(key), () => '');
}

export function useLocalPreference(key: string): [boolean, (value: boolean) => void] {
  return [useLocalValue(key) === '1', value => writeLocalPreference(key, value ? '1' : '0')];
}
