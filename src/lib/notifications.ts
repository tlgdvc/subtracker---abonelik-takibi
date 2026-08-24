import type { Lang } from "../types";

const notificationKey = "subly-last-notification-digest";

export const canUseBrowserNotifications = () =>
  typeof window !== "undefined" &&
  window.isSecureContext &&
  "Notification" in window;

export type BrowserNotificationStatus =
  | "granted"
  | "denied"
  | "default"
  | "unsupported";

export const getNotificationStatus = (): BrowserNotificationStatus => {
  if (!canUseBrowserNotifications()) return "unsupported";
  return Notification.permission;
};

export const requestNotificationPermission = async () => {
  if (!canUseBrowserNotifications()) return "unsupported" as const;
  try {
    return await Notification.requestPermission();
  } catch {
    return "unsupported" as const;
  }
};

export const sendNotificationDigest = (
  itemIds: string[],
  lang: Lang,
) => {
  if (!canUseBrowserNotifications() || Notification.permission !== "granted")
    return false;
  if (itemIds.length === 0) return false;
  const today = new Date().toISOString().slice(0, 10);
  const digest = `${today}:${[...itemIds].sort().join(",")}`;
  if (localStorage.getItem(notificationKey) === digest) return false;
  const title = lang === "tr" ? "Subly gündeminiz" : lang === "es" ? "Tu agenda de Subly" : "Your Subly agenda";
  const body =
    lang === "tr"
      ? `${itemIds.length} işlem ilgilenmenizi bekliyor.`
      : lang === "es"
        ? `${itemIds.length} acciones requieren tu atención.`
        : `${itemIds.length} actions need your attention.`;
  try {
    new Notification(title, {
      body,
      icon: "/icons/subly-app-icon-192.png",
      badge: "/icons/subly-app-icon-192.png",
      tag: "subly-digest",
    });
    localStorage.setItem(notificationKey, digest);
    return true;
  } catch {
    return false;
  }
};
