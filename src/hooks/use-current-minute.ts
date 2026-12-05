"use client";

import { useSyncExternalStore } from "react";

let currentMinuteSnapshot = 0;
let timer: ReturnType<typeof setInterval> | null = null;
const subscribers = new Set<() => void>();

function subscribe(onStoreChange: () => void) {
  subscribers.add(onStoreChange);
  if (subscribers.size === 1) {
    currentMinuteSnapshot = Date.now();
    timer = setInterval(() => {
      currentMinuteSnapshot = Date.now();
      subscribers.forEach((notify) => notify());
    }, 30_000);
  }
  return () => {
    subscribers.delete(onStoreChange);
    if (subscribers.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

function getSnapshot() {
  return currentMinuteSnapshot;
}

function getServerSnapshot() {
  return 0;
}

export function useCurrentMinute() {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
