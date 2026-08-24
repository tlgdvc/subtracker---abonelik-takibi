export interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let pendingInstallPrompt: InstallPromptEvent | null = null;
let captureStarted = false;

export const captureInstallPrompt = () => {
  if (captureStarted) return;
  captureStarted = true;
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    pendingInstallPrompt = event as InstallPromptEvent;
    window.dispatchEvent(new Event("sublyinstallchange"));
  });
  window.addEventListener("appinstalled", () => {
    pendingInstallPrompt = null;
    window.dispatchEvent(new Event("sublyinstallchange"));
  });
};

export const getInstallPrompt = () => pendingInstallPrompt;

export const isStandaloneApp = () =>
  window.matchMedia?.("(display-mode: standalone)").matches ?? false;

export const registerServiceWorker = () => {
  if (!("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    void navigator.serviceWorker.register("/sw.js", { scope: "/" });
  });
};
