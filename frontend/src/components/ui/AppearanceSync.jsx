"use client";

import { createContext, useContext, useEffect, useState, useSyncExternalStore } from "react";
import { applyChoice, readChoice, saveChoice } from "@/lib/appearance";

const AppearanceContext = createContext(null);
const noUpdates = () => () => {};

export const useAppearance = () => useContext(AppearanceContext);

// Applies the signed-in account's choice while one of its pages is open
export const AppearanceSync = ({ accountId, children }) => {
  // what was saved; null on the server, where there is no localStorage
  const saved = useSyncExternalStore(
    noUpdates,
    () => (accountId ? readChoice(accountId) : "system"),
    () => null,
  );
  const [picked, setPicked] = useState(null);
  const choice = picked ?? saved;

  useEffect(() => {
    if (!choice) return;

    applyChoice(choice);

    // on System, follow the device while the app is open
    const device = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => applyChoice(choice);
    device.addEventListener("change", follow);

    return () => {
      device.removeEventListener("change", follow);
      // leaving this account's pages goes back to the device setting
      applyChoice("system");
    };
  }, [choice]);

  const choose = (next) => {
    if (accountId) saveChoice(accountId, next);
    setPicked(next);
  };

  return (
    <AppearanceContext.Provider value={{ choice, choose }}>
      {children}
    </AppearanceContext.Provider>
  );
};
