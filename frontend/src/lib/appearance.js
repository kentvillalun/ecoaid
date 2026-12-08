// Light, Dark or System, saved per account in this browser.
// "dark" is a class on <html>; the colors are in app/globals.css.

export const CHOICES = ["light", "dark", "system"];

const storageKey = (accountId) => `appearance:${accountId}`;

export const isDark = (choice, deviceIsDark) => {
  if (choice === "dark") return true;
  if (choice === "light") return false;
  return deviceIsDark;
};

// storage can be blocked (private browsing); the app then follows the device
export const readChoice = (accountId) => {
  try {
    const saved = localStorage.getItem(storageKey(accountId));
    return CHOICES.includes(saved) ? saved : "system";
  } catch {
    return "system";
  }
};

export const saveChoice = (accountId, choice) => {
  try {
    localStorage.setItem(storageKey(accountId), choice);
  } catch {}
};

export const applyChoice = (choice) => {
  const deviceIsDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.classList.toggle("dark", isDark(choice, deviceIsDark));
};

// Runs while the page is still loading, so there is no white flash.
// Without an account (before login) it follows the device.
export const appearanceScript = (accountId) => {
  const saved = accountId
    ? `localStorage.getItem(${JSON.stringify(storageKey(accountId))})`
    : "null";

  return `try{var c=${saved};document.documentElement.classList.toggle("dark",c==="dark"||(c!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))}catch(e){}`;
};
