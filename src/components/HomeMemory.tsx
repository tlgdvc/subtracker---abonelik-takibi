import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Box,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Download,
  FileText,
  FolderOpen,
  Home,
  Laptop,
  LogOut,
  MoreHorizontal,
  Pencil,
  Plus,
  ReceiptText,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Trash2,
  Tv,
  WalletCards,
  Wrench,
  X,
} from "lucide-react";
import { useHomeMemory } from "../lib/useHomeMemory";
import type { CurrencyTotals } from "../lib/useHomeMemory";
import { sendNotificationDigest } from "../lib/notifications";
import { domainLabel, useI18n } from "../lib/i18n";
import type { HomeAsset, HomeBill, HomeSubscription, PaymentRecord } from "../types";
import {
  AssetForm,
  BillForm,
  ConfirmDelete,
  MaintenanceForm,
  SubscriptionForm,
} from "./MemoryForms";
import AdvancedSettings from "./AdvancedSettings";
import AccountSettings from "./AccountSettings";
import BrandMark from "./BrandMark";
import {
  getInstallPrompt,
  isStandaloneApp,
  type InstallPromptEvent,
} from "../lib/pwa";

type Tab = "today" | "assets" | "payments" | "settings";
type Modal =
  | { type: "asset"; item?: HomeAsset }
  | { type: "bill"; item?: HomeBill }
  | { type: "subscription"; item?: HomeSubscription }
  | { type: "detail"; item: HomeAsset }
  | { type: "maintenance"; item: HomeAsset }
  | {
      type: "delete";
      entity: "asset" | "bill" | "subscription";
      id: string;
      name: string;
    }
  | null;
const pageLocale = () =>
  document.documentElement.lang === "en"
    ? "en-US"
    : document.documentElement.lang === "es"
      ? "es-ES"
      : "tr-TR";
const money = (value: number) =>
  new Intl.NumberFormat(pageLocale(), {
    style: "currency",
    currency: "TRY",
    maximumFractionDigits: 0,
  }).format(value);
const moneyInCurrency = (value: number, currency: keyof CurrencyTotals) =>
  new Intl.NumberFormat(pageLocale(), {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(value);
const moneyTotals = (totals: CurrencyTotals) => {
  const values = (Object.entries(totals) as [keyof CurrencyTotals, number][])
    .filter(([, amount]) => amount !== 0)
    .map(([currency, amount]) => moneyInCurrency(amount, currency));
  return values.length ? values.join(" · ") : money(0);
};
const shortDate = (value: string) =>
  new Intl.DateTimeFormat(pageLocale(), {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(`${value.slice(0, 10)}T12:00:00`));
const assetIcon = (name: string) => {
  const value = name.toLocaleLowerCase("tr-TR");
  if (value.includes("telefon")) return <Smartphone size={20} />;
  if (value.includes("tv") || value.includes("televizyon"))
    return <Tv size={20} />;
  if (value.includes("laptop") || value.includes("macbook"))
    return <Laptop size={20} />;
  return <Box size={20} />;
};

export default function HomeMemory({ userId, userEmail, onSignOut }: { userId?: string; userEmail?: string; onSignOut?: () => void }) {
  const memory = useHomeMemory(userId);
  const { t, lang, setLang } = useI18n();
  const [tab, setTab] = useState<Tab>("today");
  const [modal, setModal] = useState<Modal>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("Tümü");
  const [showNotifications, setShowNotifications] = useState(false);
  const [showHomes, setShowHomes] = useState(false);
  const [newHome, setNewHome] = useState("");
  const dayStatus = useCallback((value: string) => {
    const due = new Date(`${value.slice(0, 10)}T12:00:00`);
    const now = new Date();
    const today = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      12,
    );
    const days = Math.round((due.getTime() - today.getTime()) / 86_400_000);
    if (days < 0) return t("overdue", { count: Math.abs(days) });
    if (days === 0) return t("dueToday");
    if (days === 1) return t("dueTomorrow");
    return t("daysLeft", { count: days });
  }, [t]);
  const activeHome = memory.state.households.find(
    (item) => item.id === memory.activeHouseholdId,
  );
  const notifications = useMemo(
    () => [
      ...memory.paymentAlerts.map((item) => ({
        id: `bill-${item.id}`,
        title: item.name,
        detail: `${dayStatus(item.dueDate)} · ${shortDate(item.dueDate)} · ${money(item.amount)}`,
        tone: "amber",
      })),
      ...memory.subscriptionAlerts.map((item) => ({
        id: `subscription-${item.id}`,
        title: item.service_name,
        detail: `${dayStatus(item.nextPaymentDate)} · ${shortDate(item.nextPaymentDate)} · ${item.currency === "TRY" ? money(item.price) : `${item.currency} ${item.price}`}`,
        tone: "amber",
      })),
      ...memory.warrantyAlerts.map((item) => ({
        id: `warranty-${item.id}`,
        title: `${item.name} · ${t("warranty")}`,
        detail: `${dayStatus(item.warrantyEndDate!)} · ${shortDate(item.warrantyEndDate!)}`,
        tone: "rose",
      })),
      ...memory.maintenanceAlerts.map(({ asset, record }) => ({
        id: `maintenance-${record.id}`,
        title: `${asset.name}: ${record.title}`,
        detail: `${dayStatus(record.nextDate!)} · ${shortDate(record.nextDate!)}`,
        tone: "indigo",
      })),
    ],
    [
      memory.paymentAlerts,
      memory.subscriptionAlerts,
      memory.warrantyAlerts,
      memory.maintenanceAlerts,
      t,
      dayStatus,
    ],
  );
  const visibleAssets = useMemo(
    () =>
      memory.assets.filter((asset) => {
        const locale =
          lang === "en" ? "en-US" : lang === "es" ? "es-ES" : "tr-TR";
        const matchesSearch = [
          asset.name,
          asset.brand,
          asset.model,
          asset.room,
          asset.category,
          domainLabel(asset.category, lang),
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase(locale)
          .includes(query.toLocaleLowerCase(locale));
        return (
          matchesSearch && (filter === "Tümü" || asset.category === filter)
        );
      }),
    [memory.assets, query, filter, lang],
  );
  useEffect(() => {
    if (!memory.state.preferences.enabled) return;
    sendNotificationDigest(
      notifications.map((item) => item.id),
      lang,
    );
  }, [notifications, lang, memory.state.preferences.enabled]);
  const deleteSelected = () => {
    if (!modal || modal.type !== "delete") return;
    if (modal.entity === "asset") memory.removeAsset(modal.id);
    if (modal.entity === "bill") memory.removeBill(modal.id);
    if (modal.entity === "subscription") memory.removeSubscription(modal.id);
    setModal(null);
  };

  if (memory.cloudLoading) {
    return <div className="grid min-h-screen place-items-center bg-[#f5f6f8] text-sm font-bold text-slate-500">{t("cloudLoading")}</div>;
  }

  return (
    <div className="min-h-screen bg-[#f5f6f8] text-slate-950 selection:bg-indigo-200">
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
          <button
            className="flex min-h-11 min-w-0 items-center gap-2 sm:gap-3"
            onClick={() => setTab("today")}
            aria-label="Subly"
          >
            <BrandMark />
            <span className="text-lg font-extrabold tracking-tight">Subly</span>
            <span className="hidden rounded-full bg-indigo-50 px-2.5 py-1 text-[10px] font-bold text-indigo-700 md:inline">
              {t("homeMemory")}
            </span>
            <span
              className={`hidden items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold lg:flex ${memory.cloudError ? "bg-rose-50 text-rose-700" : "bg-emerald-50 text-emerald-700"}`}
              title={memory.cloudError ? t("cloudSyncError") : undefined}
            >
              <ShieldCheck size={12} />
              {memory.cloudError
                ? lang === "tr"
                  ? "Senkronizasyonu kontrol edin"
                  : lang === "es"
                    ? "Revisar sincronización"
                    : "Check sync"
                : memory.cloudMode
                  ? lang === "tr"
                    ? "Bulutta korumalı"
                    : lang === "es"
                      ? "Protegido en la nube"
                      : "Cloud protected"
                  : lang === "tr"
                    ? "Bu cihazda"
                    : lang === "es"
                      ? "En este dispositivo"
                      : "On this device"}
            </span>
          </button>
          <div className="relative ml-auto mr-2">
            <button
              onClick={() => setShowHomes(!showHomes)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold"
            >
              <Home size={15} className="text-indigo-600" />
              <span className="max-w-28 truncate">
                {domainLabel(activeHome?.name ?? "", lang)}
              </span>
              <ChevronDown size={14} />
            </button>
            {showHomes && (
              <div className="absolute right-0 top-12 z-50 w-64 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl">
                {memory.state.households.map((home) => (
                  <button
                    key={home.id}
                    onClick={() => {
                      memory.setActiveHouseholdId(home.id);
                      setShowHomes(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-bold ${home.id === memory.activeHouseholdId ? "bg-indigo-50 text-indigo-700" : "hover:bg-slate-50"}`}
                  >
                    <Home size={16} />
                    {domainLabel(home.name, lang)}
                  </button>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (newHome.trim()) {
                      memory.addHousehold(newHome);
                      setNewHome("");
                      setShowHomes(false);
                    }
                  }}
                  className="mt-2 flex gap-2 border-t border-slate-100 pt-2"
                >
                  <input
                    value={newHome}
                    onChange={(e) => setNewHome(e.target.value)}
                    placeholder={t("newHome")}
                    className="min-w-0 flex-1 rounded-lg bg-slate-50 px-3 py-2 text-xs outline-none"
                  />
                  <button className="grid h-8 w-8 place-items-center rounded-lg bg-indigo-600 text-white">
                    <Plus size={15} />
                  </button>
                </form>
              </div>
            )}
          </div>
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative grid h-11 w-11 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500"
              aria-label={t("notifications")}
            >
              <Bell size={18} />
              {notifications.length > 0 && (
                <span className="absolute right-1.5 top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-indigo-600 px-1 text-[9px] font-bold text-white">
                  {notifications.length}
                </span>
              )}
            </button>
            {showNotifications && (
              <div className="fixed inset-x-4 top-20 z-50 rounded-2xl border border-slate-200 bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-88">
                <div className="flex items-center justify-between px-2 py-1">
                  <p className="text-sm font-extrabold">{t("upcoming")}</p>
                  <button
                    className="grid h-9 w-9 place-items-center"
                    onClick={() => setShowNotifications(false)}
                    aria-label={t("close")}
                  >
                    <X size={16} />
                  </button>
                </div>
                <div className="mt-2 max-h-[60vh] space-y-1 overflow-y-auto">
                  {notifications.length ? (
                    notifications.map((item) => (
                      <div key={item.id} className="rounded-xl bg-slate-50 p-3">
                        <p className="text-xs font-extrabold">{item.title}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {item.detail}
                        </p>
                      </div>
                    ))
                  ) : (
                    <p className="p-5 text-center text-xs text-slate-400">
                      {t("noUpcoming")}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 pb-36 pt-8 sm:pb-32">
        {memory.storageError && (
          <div role="alert" className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold leading-6 text-rose-700">
            {t("storageError")}
          </div>
        )}
        {memory.cloudError && (
          <div role="alert" className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-bold leading-6 text-rose-700">
            {memory.cloudError === "cloud_document_failed" ? t("cloudDocumentError") : t("cloudSyncError")}
          </div>
        )}
        {tab === "today" && (
          <section className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-indigo-600">
                {domainLabel(activeHome?.name ?? "", lang)}
              </p>
              <h1 className="max-w-2xl text-[2rem] font-extrabold leading-[1.08] tracking-[-0.04em] sm:text-4xl">
                {t("hero")}
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-slate-500">
                {t("heroSub")}
              </p>
            </div>
            <button
              onClick={() => setModal({ type: "asset" })}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 md:w-auto"
            >
              <Plus size={18} /> {t("addProduct")}
            </button>
          </section>
        )}
        <nav
          className="fixed inset-x-0 bottom-0 z-40 mx-auto grid max-w-6xl grid-cols-4 border-t border-slate-200 bg-white/95 px-2 pb-[max(.5rem,env(safe-area-inset-bottom))] pt-2 shadow-[0_-12px_35px_rgba(15,23,42,.12)] backdrop-blur-xl sm:inset-x-5 sm:bottom-4 sm:rounded-2xl sm:border sm:p-1.5"
          aria-label={
            lang === "tr"
              ? "Ana gezinme"
              : lang === "es"
                ? "Navegación principal"
                : "Main navigation"
          }
        >
          {(
            [
              ["today", t("overview"), Sparkles],
              ["assets", t("myHome"), Home],
              ["payments", t("payments"), WalletCards],
              ["settings", t("settings"), Settings],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[10px] font-bold transition sm:min-h-12 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm ${tab === id ? "bg-slate-950 text-white shadow-sm" : "text-slate-500 hover:bg-slate-50"}`}
            >
              <Icon size={18} />
              <span className="max-w-full truncate">{label}</span>
            </button>
          ))}
        </nav>

        {tab === "today" && (
          <TodayView
            memory={memory}
            notifications={notifications}
            openAsset={() => setModal({ type: "asset" })}
            openAssets={() => setTab("assets")}
            openPayments={() => setTab("payments")}
          />
        )}
        {tab === "assets" && (
          <AssetsView
            assets={visibleAssets}
            query={query}
            setQuery={setQuery}
            filter={filter}
            setFilter={setFilter}
            onOpen={(item) => setModal({ type: "detail", item })}
            onEdit={(item) => setModal({ type: "asset", item })}
            onDelete={(item) =>
              setModal({
                type: "delete",
                entity: "asset",
                id: item.id,
                name: item.name,
              })
            }
            onAdd={() => setModal({ type: "asset" })}
          />
        )}
        {tab === "payments" && (
          <PaymentsView
            bills={memory.bills}
            subscriptions={memory.subscriptions}
            paymentRecords={memory.paymentRecords}
            totals={{
              bills: memory.unpaidBillTotals,
              subscriptions: memory.monthlySubscriptionTotals,
            }}
            onToggle={memory.toggleBill}
            onAddBill={() => setModal({ type: "bill" })}
            onAddSubscription={() => setModal({ type: "subscription" })}
            onEditBill={(item) => setModal({ type: "bill", item })}
            onEditSubscription={(item) =>
              setModal({ type: "subscription", item })
            }
            onDelete={(entity, id, name) =>
              setModal({ type: "delete", entity, id, name })
            }
          />
        )}
        {tab === "settings" && (
          <>
            <SettingsView lang={lang} setLang={setLang} cloudMode={memory.cloudMode} />
            <AdvancedSettings memory={memory} />
            {userId && onSignOut && <AccountSettings userId={userId} email={userEmail} onSignOut={onSignOut} />}
          </>
        )}
      </main>

      <AnimatePresence>
        {modal?.type === "asset" && (
          <AssetForm
            householdId={memory.activeHouseholdId}
            households={memory.state.households}
            initial={modal.item}
            onClose={() => setModal(null)}
            onSave={(item) => {
              memory.saveAsset(item);
              setModal(null);
              setTab("assets");
            }}
          />
        )}
        {modal?.type === "bill" && (
          <BillForm
            householdId={memory.activeHouseholdId}
            initial={modal.item}
            onClose={() => setModal(null)}
            onSave={(item) => {
              memory.saveBill(item);
              setModal(null);
            }}
          />
        )}
        {modal?.type === "subscription" && (
          <SubscriptionForm
            householdId={memory.activeHouseholdId}
            initial={modal.item}
            onClose={() => setModal(null)}
            onSave={(item) => {
              memory.saveSubscription(item);
              setModal(null);
            }}
          />
        )}
        {modal?.type === "detail" && (
          <AssetDetail
            asset={modal.item}
            onClose={() => setModal(null)}
            onEdit={() => setModal({ type: "asset", item: modal.item })}
            onMaintenance={() =>
              setModal({ type: "maintenance", item: modal.item })
            }
          />
        )}
        {modal?.type === "maintenance" && (
          <MaintenanceForm
            onClose={() => setModal(null)}
            onSave={(record) => {
              memory.addMaintenance(modal.item.id, record);
              setModal(null);
            }}
          />
        )}
        {modal?.type === "delete" && (
          <ConfirmDelete
            name={modal.name}
            onClose={() => setModal(null)}
            onConfirm={deleteSelected}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TodayView({
  memory,
  notifications,
  openAsset,
  openAssets,
  openPayments,
}: {
  memory: ReturnType<typeof useHomeMemory>;
  notifications: { id: string; title: string; detail: string; tone: string }[];
  openAsset: () => void;
  openAssets: () => void;
  openPayments: () => void;
}) {
  const { t, lang } = useI18n();
  const unpaidCount = memory.bills.filter((item) => !item.isPaid).length;
  const missingDocumentCount = memory.assets.filter(
    (item) => item.documents.length === 0,
  ).length;
  const paymentAlertCount =
    memory.paymentAlerts.length + memory.subscriptionAlerts.length;
  const warrantyCount = memory.warrantyAlerts.length;
  const maintenanceCount = memory.maintenanceAlerts.length;
  const goToUpcoming = () =>
    document
      .getElementById("upcoming-items")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  const hasProductMemory = memory.assets.some(
    (item) => item.documents.length > 0 || Boolean(item.warrantyEndDate),
  );
  const hasPaymentMemory = memory.bills.length + memory.subscriptions.length > 0;
  const nextStep = !hasProductMemory && memory.assets.length > 0
    ? {
        title: lang === "tr" ? "İlk ürün hafızanızı tamamlayın." : lang === "es" ? "Completa la memoria de tu primer producto." : "Complete your first product memory.",
        body: lang === "tr" ? "Garanti tarihini veya faturayı eklediğinizde Subly sizin için gerçekten hatırlamaya başlar." : lang === "es" ? "Añade la garantía o el recibo para que Subly empiece a recordar por ti." : "Add a warranty date or receipt so Subly can start remembering for you.",
        button: lang === "tr" ? "Ürün detayını tamamla" : lang === "es" ? "Completar detalles" : "Complete product details",
        action: openAssets,
      }
    : hasProductMemory && !hasPaymentMemory
      ? {
          title: lang === "tr" ? "Bir sonraki ödemeyi Subly hatırlasın." : lang === "es" ? "Deja que Subly recuerde tu próximo pago." : "Let Subly remember your next payment.",
          body: lang === "tr" ? "Fatura veya abonelik ekleyin; yaklaşan tarihi tek gündemde görün." : lang === "es" ? "Añade una factura o suscripción y consulta la próxima fecha en tu agenda." : "Add a bill or subscription and see its next date in your agenda.",
          button: lang === "tr" ? "Ödeme ekle" : lang === "es" ? "Añadir pago" : "Add a payment",
          action: openPayments,
        }
      : null;
  return (
    <div className="space-y-5 sm:space-y-7">
      {memory.assets.length === 0 && <FirstMemoryCard onAdd={openAsset} />}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Metric
          icon={<Box size={19} />}
          label={t("registeredProduct")}
          value={`${memory.assets.length}`}
          detail={
            missingDocumentCount === 0
              ? t("documentsComplete")
              : t("missingDocs", { count: missingDocumentCount })
          }
          tone="indigo"
        />
        <Metric
          icon={<CircleDollarSign size={19} />}
          label={t("homeValue")}
          value={moneyTotals(memory.totalAssetValues)}
          detail={t("recordedValue")}
          tone="emerald"
        />
        <Metric
          icon={<ReceiptText size={19} />}
          label={t("billsToPay")}
          value={moneyTotals(memory.unpaidBillTotals)}
          detail={t("billsWaiting", { count: unpaidCount })}
          tone="amber"
        />
        <Metric
          icon={<Bell size={19} />}
          label={t("upcomingActions")}
          value={`${notifications.length}`}
          detail={t("actionBreakdown", {
            payments: paymentAlertCount,
            warranties: warrantyCount,
            maintenance: maintenanceCount,
          })}
          tone="rose"
          onClick={goToUpcoming}
        />
      </section>
      <section
        id="upcoming-items"
        className="min-w-0 scroll-mt-24 grid gap-5 lg:grid-cols-[1.3fr_.7fr]"
      >
        <div className="min-w-0 rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
                {t("upcomingActions")}
              </p>
              <h2 className="mt-1 text-lg font-extrabold sm:text-xl">
                {t("whatToDo")}
              </h2>
            </div>
            <CalendarDays className="shrink-0 text-indigo-600" />
          </div>
          <div className="space-y-2">
            {notifications.slice(0, 6).map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3.5 sm:gap-4 sm:p-4"
              >
                <span
                  className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${item.tone === "amber" ? "bg-amber-50 text-amber-600" : item.tone === "rose" ? "bg-rose-50 text-rose-600" : "bg-indigo-50 text-indigo-600"}`}
                >
                  {item.tone === "amber" ? (
                    <ReceiptText size={18} />
                  ) : item.tone === "rose" ? (
                    <ShieldCheck size={18} />
                  ) : (
                    <Wrench size={18} />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-extrabold">
                    {item.title}
                  </span>
                  <span className="text-xs text-slate-400">{item.detail}</span>
                </span>
              </div>
            ))}
            {notifications.length === 0 && (
              <div className="py-14 text-center text-sm text-slate-400">
                {t("allGood")}
              </div>
            )}
          </div>
        </div>
        <div className="min-w-0 overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white/10 text-indigo-300">
            <Sparkles size={20} />
          </span>
          <p className="mt-8 text-xs font-bold uppercase tracking-[.16em] text-indigo-300">
            {t("insight")}
          </p>
          <h2 className="mt-2 text-2xl font-extrabold tracking-tight">
            {nextStep?.title ?? t("memoryGrowing")}
          </h2>
          <p className="mt-3 text-sm leading-6 text-slate-400">
            {nextStep?.body ??
              t("memoryStats", {
                products: memory.assets.length,
                documents: memory.assets.reduce(
                  (sum, item) => sum + item.documents.length,
                  0,
                ),
                maintenance: memory.assets.reduce(
                  (sum, item) => sum + item.maintenance.length,
                  0,
                ),
              })}
          </p>
          <button
            onClick={nextStep?.action ?? (memory.assets.length ? openAssets : openAsset)}
            className="mt-8 flex min-h-12 w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-sm font-bold text-slate-950"
          >
            {nextStep?.button ?? (memory.assets.length ? t("openMemory") : t("firstProduct"))}{" "}
            <Plus size={17} />
          </button>
        </div>
      </section>
    </div>
  );
}

function FirstMemoryCard({ onAdd }: { onAdd: () => void }) {
  const { lang } = useI18n();
  const content = lang === "tr"
    ? { label: "İLK ADIM", title: "Dijital ev hafızanızı oluşturalım.", body: "Televizyon, telefon veya kahve makinesi… İlk ürününüzü ekleyin; garanti, belge ve bakım geçmişini Subly sizin için düzenlesin.", button: "İlk ürünümü ekle" }
    : lang === "es"
      ? { label: "PRIMER PASO", title: "Crea la memoria digital de tu hogar.", body: "Televisor, teléfono o cafetera… Añade tu primer producto y Subly organizará su garantía, documentos y mantenimiento.", button: "Añadir mi primer producto" }
      : { label: "FIRST STEP", title: "Build your digital home memory.", body: "TV, phone or coffee maker… Add your first product and Subly will organize its warranty, documents and maintenance.", button: "Add my first product" };
  return <section className="overflow-hidden rounded-3xl bg-slate-950 p-6 text-white shadow-xl sm:p-8"><div className="max-w-2xl"><p className="text-xs font-bold tracking-[.18em] text-indigo-300">{content.label}</p><h2 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">{content.title}</h2><p className="mt-3 text-sm leading-6 text-slate-300">{content.body}</p><button onClick={onAdd} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-bold text-slate-950 sm:w-auto"><Plus size={17} />{content.button}</button></div></section>;
}

function AssetsView({
  assets,
  query,
  setQuery,
  filter,
  setFilter,
  onOpen,
  onEdit,
  onDelete,
  onAdd,
}: {
  assets: HomeAsset[];
  query: string;
  setQuery: (value: string) => void;
  filter: string;
  setFilter: (value: string) => void;
  onOpen: (item: HomeAsset) => void;
  onEdit: (item: HomeAsset) => void;
  onDelete: (item: HomeAsset) => void;
  onAdd: () => void;
}) {
  const { t, lang } = useI18n();
  const filters = [
    "Tümü",
    "Elektronik",
    "Beyaz Eşya",
    "Mutfak",
    "Ev",
    "Ulaşım",
  ];
  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-7">
      <div className="mb-5 flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              {t("myHome")}
            </p>
            <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">
              {t("productsShown", { count: assets.length })}
            </h2>
          </div>
          <button
            onClick={onAdd}
            className="flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-indigo-600 px-3 text-xs font-bold text-white sm:px-4 sm:text-sm"
          >
            <Plus size={17} />
            <span className="hidden sm:inline">{t("addProduct")}</span>
          </button>
        </div>
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={17}
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("search")}
            className="min-h-12 w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 text-sm outline-none focus:border-indigo-400 lg:w-72"
          />
        </div>
      </div>
      <div className="-mx-1 mb-5 flex gap-2 overflow-x-auto px-1 pb-2 scrollbar-hide">
        {filters.map((item) => (
          <button
            key={item}
            onClick={() => setFilter(item)}
            className={`min-h-11 whitespace-nowrap rounded-full px-3 text-xs font-bold ${filter === item ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-500"}`}
          >
            {item === "Tümü" ? t("all") : domainLabel(item, lang)}
          </button>
        ))}
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {assets.map((asset) => (
          <article
            key={asset.id}
            className="group rounded-2xl border border-slate-200 p-4 transition hover:border-indigo-200 hover:shadow-md"
          >
            <button
              onClick={() => onOpen(asset)}
              className="flex w-full items-start gap-3 text-left sm:gap-4"
            >
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
                {assetIcon(asset.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-extrabold">
                  {asset.name}
                </span>
                <span className="mt-1 block truncate text-xs text-slate-400">
                  {[asset.brand, asset.model, asset.room]
                    .filter(Boolean)
                    .join(" · ") || domainLabel(asset.category, lang)}
                </span>
                <span className="mt-3 flex gap-3 text-[10px] font-bold text-slate-400">
                  <span>
                    {asset.documents.length} {t("documents")}
                  </span>
                  <span>
                    {asset.maintenance.length} {t("maintenances")}
                  </span>
                </span>
              </span>
            </button>
            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
              <span className="max-w-[55%] truncate text-xs font-extrabold text-slate-700">
                {asset.purchasePrice
                  ? money(asset.purchasePrice)
                  : t("valueMissing")}
              </span>
              <span className="flex gap-1">
                <button
                  onClick={() => onEdit(asset)}
                  className="grid h-11 w-11 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50 hover:text-indigo-600"
                  aria-label={`${t("edit")}: ${asset.name}`}
                >
                  <Pencil size={16} />
                </button>
                <button
                  onClick={() => onDelete(asset)}
                  className="grid h-11 w-11 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                  aria-label={`${t("delete")}: ${asset.name}`}
                >
                  <Trash2 size={16} />
                </button>
              </span>
            </div>
          </article>
        ))}
      </div>
      {assets.length === 0 && (
        <div className="py-20 text-center">
          <Box className="mx-auto text-slate-300" size={36} />
          <p className="mt-3 text-sm font-bold text-slate-400">
            {t("noSearchResult")}
          </p>
        </div>
      )}
    </section>
  );
}

function PaymentsView({
  bills,
  subscriptions,
  paymentRecords,
  totals,
  onToggle,
  onAddBill,
  onAddSubscription,
  onEditBill,
  onEditSubscription,
  onDelete,
}: {
  bills: HomeBill[];
  subscriptions: HomeSubscription[];
  paymentRecords: PaymentRecord[];
  totals: { bills: CurrencyTotals; subscriptions: CurrencyTotals };
  onToggle: (id: string) => void;
  onAddBill: () => void;
  onAddSubscription: () => void;
  onEditBill: (item: HomeBill) => void;
  onEditSubscription: (item: HomeSubscription) => void;
  onDelete: (entity: "bill" | "subscription", id: string, name: string) => void;
}) {
  const { t } = useI18n();
  const cycle = (value: HomeSubscription["billingCycle"]) =>
    value === "yearly"
      ? t("yearly")
      : value === "quarterly"
        ? t("quarterly")
        : value === "weekly"
          ? t("weekly")
          : t("monthly");
  return (
    <section className="grid gap-5 lg:grid-cols-2">
      <PaymentPanel
        title={t("billsToPay")}
        subtitle={t("pendingPayment", {
          count: bills.filter((item) => !item.isPaid).length,
        })}
        total={totals.bills}
        onAdd={onAddBill}
      >
        {bills.map((item) => (
          <div key={item.id}>
            <PaymentRow
              name={item.name}
              detail={item.isPaid ? t("paid") : shortDate(item.dueDate)}
              amount={item.amount}
              currency={item.currency}
              done={item.isPaid}
              onToggle={() => onToggle(item.id)}
              onEdit={() => onEditBill(item)}
              onDelete={() => onDelete("bill", item.id, item.name)}
            />
          </div>
        ))}
        {bills.length === 0 && <EmptyPaymentList text={t("noBills")} />}
      </PaymentPanel>
      <PaymentPanel
        title={t("regularPayments")}
        subtitle={t("activeSubscription", {
          count: subscriptions.filter((item) => item.active).length,
        })}
        total={totals.subscriptions}
        onAdd={onAddSubscription}
      >
        {subscriptions.map((item) => (
          <div key={item.id}>
            <PaymentRow
              name={item.service_name}
              detail={`${shortDate(item.nextPaymentDate)} · ${cycle(item.billingCycle)}`}
              amount={item.price}
              currency={item.currency}
              done={!item.active}
              onEdit={() => onEditSubscription(item)}
              onDelete={() =>
                onDelete("subscription", item.id, item.service_name)
              }
            />
          </div>
        ))}
        {subscriptions.length === 0 && (
          <EmptyPaymentList text={t("noSubscriptions")} />
        )}
      </PaymentPanel>
      <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 lg:col-span-2">
        <h2 className="text-xl font-extrabold">{t("paymentHistory")}</h2>
        <div className="mt-4 grid gap-2 md:grid-cols-2">
          {paymentRecords.slice(-6).reverse().map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 p-4">
              <span className="min-w-0">
                <span className="block truncate text-sm font-extrabold">{item.billName}</span>
                <span className="mt-1 block text-xs text-slate-400">
                  {t("paidOn", { date: shortDate(item.paidAt.slice(0, 10)) })}
                </span>
              </span>
              <span className="shrink-0 text-sm font-extrabold">
                {moneyInCurrency(item.amount, item.currency)}
              </span>
            </div>
          ))}
          {paymentRecords.length === 0 && (
            <p className="py-6 text-sm text-slate-400">{t("noPaymentHistory")}</p>
          )}
        </div>
      </div>
    </section>
  );
}
function PaymentPanel({
  title,
  subtitle,
  total,
  onAdd,
  children,
}: {
  title: string;
  subtitle: string;
  total: CurrencyTotals;
  onAdd: () => void;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="mb-5 flex items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[10px] font-bold uppercase tracking-widest text-slate-400 sm:text-xs">
            {subtitle}
          </p>
          <h2 className="mt-1 text-xl font-extrabold sm:text-2xl">{title}</h2>
        </div>
        <div className="shrink-0 text-right">
          <p className="max-w-40 text-base font-extrabold leading-5 sm:max-w-56 sm:text-lg">
            {moneyTotals(total)}
          </p>
          <button
            onClick={onAdd}
            className="mt-1 min-h-11 text-xs font-bold text-indigo-600"
          >
            {t("newAdd")}
          </button>
        </div>
      </div>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
function PaymentRow({
  name,
  detail,
  amount,
  currency,
  done,
  onToggle,
  onEdit,
  onDelete,
}: {
  name: string;
  detail: string;
  amount: number;
  currency: string;
  done: boolean;
  onToggle?: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-slate-100 p-3">
      {onToggle ? <button
        onClick={onToggle}
        aria-label={`${done ? t("markUnpaid") : t("markPaid")}: ${name}`}
        className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${done ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}
      >
        {done ? <Check size={17} /> : <ReceiptText size={17} />}
      </button> : <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl ${done ? "bg-slate-100 text-slate-400" : "bg-indigo-50 text-indigo-600"}`}>
        <ReceiptText size={17} />
      </span>}
      <span className="min-w-0 flex-1">
        <span
          className={`block truncate text-sm font-extrabold ${done ? "text-slate-400 line-through" : ""}`}
        >
          {name}
        </span>
        <span className="block text-xs text-slate-400">{detail}</span>
      </span>
      <span className="text-sm font-extrabold">
        {currency === "TRY"
          ? money(amount)
          : `${currency === "USD" ? "$" : "€"}${amount}`}
      </span>
      <span className="flex">
        <button
          onClick={onEdit}
          className="grid h-11 w-11 place-items-center rounded-lg text-slate-400 hover:bg-indigo-50"
          aria-label={`${t("edit")}: ${name}`}
        >
          <Pencil size={14} />
        </button>
        <button
          onClick={onDelete}
          className="grid h-11 w-11 place-items-center rounded-lg text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          aria-label={`${t("delete")}: ${name}`}
        >
          <Trash2 size={14} />
        </button>
      </span>
    </div>
  );
}

function EmptyPaymentList({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-200 px-4 py-6 text-center">
      <ReceiptText className="mx-auto text-slate-300" size={22} />
      <p className="mt-2 text-xs font-bold text-slate-400">{text}</p>
    </div>
  );
}

function SettingsView({
  lang,
  setLang,
  cloudMode,
}: {
  lang: "tr" | "en" | "es";
  setLang: (lang: "tr" | "en" | "es") => void;
  cloudMode: boolean;
}) {
  const { t } = useI18n();
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(() => getInstallPrompt());
  const [installed, setInstalled] = useState(() => isStandaloneApp());
  useEffect(() => {
    const onChange = () => {
      setInstallPrompt(getInstallPrompt());
      setInstalled(isStandaloneApp());
    };
    window.addEventListener("sublyinstallchange", onChange);
    return () => window.removeEventListener("sublyinstallchange", onChange);
  }, []);
  const installCopy = lang === "tr"
    ? { title: "Subly'yi telefonunuza ekleyin", body: "Daha hızlı açın ve ev hafızanıza ana ekranınızdan ulaşın.", button: "Uygulamayı yükle", ready: "Subly bu cihazda uygulama olarak açık." }
    : lang === "es"
      ? { title: "Añade Subly a tu teléfono", body: "Ábrelo más rápido y accede a la memoria de tu hogar desde la pantalla de inicio.", button: "Instalar aplicación", ready: "Subly está abierto como aplicación en este dispositivo." }
      : { title: "Add Subly to your phone", body: "Open it faster and reach your home memory from your home screen.", button: "Install app", ready: "Subly is open as an app on this device." };
  return (
    <section>
      <div className="mb-5">
        <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
          {t("settings")}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">
          {t("settings")}
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
          {t("settingsIntro")}
        </p>
      </div>
      <div className="grid gap-4 sm:gap-5 lg:grid-cols-2">
      {(installPrompt || installed) && (
        <div className="rounded-3xl bg-slate-950 p-5 text-white shadow-xl sm:p-6 lg:col-span-2">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-xl font-extrabold">{installCopy.title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-400">{installed ? installCopy.ready : installCopy.body}</p>
            </div>
            {installPrompt && !installed && (
              <button
                type="button"
                onClick={async () => {
                  await installPrompt.prompt();
                  const choice = await installPrompt.userChoice;
                  if (choice.outcome === "accepted") setInstallPrompt(null);
                }}
                className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-white px-5 text-sm font-bold text-slate-950"
              >
                <Download size={17} /> {installCopy.button}
              </button>
            )}
          </div>
        </div>
      )}
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-xl font-extrabold">{t("language")}</h2>
        <p className="mt-3 text-sm leading-6 text-slate-500">
          {t("languageInfo")}
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {(
            [
              ["tr", t("languageTR")],
              ["en", t("languageEN")],
              ["es", t("languageES")],
            ] as const
          ).map(([code, label]) => (
            <button
              key={code}
              onClick={() => setLang(code)}
              className={`min-h-12 rounded-xl px-2 text-xs font-bold sm:text-sm ${lang === code ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600"}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
            <ShieldCheck size={20} />
          </span>
          <div>
            <h3 className="font-extrabold">{cloudMode ? t("cloudPrivate") : t("localPrivate")}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {cloudMode ? t("cloudPrivateInfo") : t("localPrivateInfo")}
            </p>
          </div>
        </div>
      </div>
      </div>
    </section>
  );
}

function AssetDetail({
  asset,
  onClose,
  onEdit,
  onMaintenance,
}: {
  asset: HomeAsset;
  onClose: () => void;
  onEdit: () => void;
  onMaintenance: () => void;
}) {
  const { t, lang } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      previousFocus.current?.focus();
    };
  }, [onClose]);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 pt-12 backdrop-blur-sm sm:grid sm:place-items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        ref={dialogRef}
        initial={{ y: 20 }}
        animate={{ y: 0 }}
        className="max-h-[calc(100dvh-3rem)] w-full max-w-2xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-[92vh] sm:rounded-3xl sm:p-8"
      >
        <div className="flex items-start gap-3 sm:gap-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-indigo-50 text-indigo-600 sm:h-14 sm:w-14">
            {assetIcon(asset.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">
              {domainLabel(asset.category, lang)}
            </p>
            <h2 className="mt-1 truncate text-xl font-extrabold sm:text-2xl">
              {asset.name}
            </h2>
            <p className="mt-1 truncate text-sm text-slate-400">
              {[asset.brand, asset.model, asset.room]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <button
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100"
            aria-label={t("close")}
          >
            <X size={18} />
          </button>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-2 sm:mt-7 sm:grid-cols-3 sm:gap-3">
          <Info
            label={t("purchase")}
            value={
              asset.purchaseDate ? shortDate(asset.purchaseDate) : t("notAdded")
            }
          />
          <Info
            label={t("value")}
            value={
              asset.purchasePrice ? money(asset.purchasePrice) : t("notAdded")
            }
          />
          <Info
            label={t("warranty")}
            value={
              asset.warrantyEndDate
                ? shortDate(asset.warrantyEndDate)
                : t("notAdded")
            }
          />
        </div>
        {asset.serialNumber && (
          <p className="mt-4 break-all rounded-xl bg-slate-50 p-3 text-xs">
            <span className="font-bold text-slate-400">{t("serialNo")}: </span>
            {asset.serialNumber}
          </p>
        )}
        <div className="mt-7 grid gap-6 md:grid-cols-2">
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-extrabold">{t("documentsTitle")}</h3>
              <span className="text-xs text-slate-400">
                {asset.documents.length}
              </span>
            </div>
            <div className="space-y-2">
              {asset.documents.map((document) =>
                document.dataUrl ? (
                  <a
                    key={document.id}
                    href={document.dataUrl}
                    download={document.name}
                    className="flex min-h-12 items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-bold"
                  >
                    <FolderOpen
                      size={16}
                      className="shrink-0 text-indigo-600"
                    />
                    <span className="min-w-0 flex-1 truncate">
                      {document.name}
                    </span>
                    <Download size={14} />
                  </a>
                ) : (
                  <div
                    key={document.id}
                    className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 text-xs font-bold"
                  >
                    <FileText size={16} />
                    {document.name}
                  </div>
                ),
              )}
              {asset.documents.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                  {t("noDocument")}
                </p>
              )}
            </div>
          </div>
          <div>
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-extrabold">{t("maintenanceHistory")}</h3>
              <button
                onClick={onMaintenance}
                className="min-h-11 text-xs font-bold text-indigo-600"
              >
                {t("addMaintenance")}
              </button>
            </div>
            <div className="space-y-2">
              {asset.maintenance.map((record) => (
                <div key={record.id} className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xs font-extrabold">{record.title}</p>
                  <p className="mt-1 text-[11px] text-slate-400">
                    {shortDate(record.date)}
                    {record.cost ? ` · ${money(record.cost)}` : ""}
                    {record.nextDate
                      ? ` · ${t("next")}: ${shortDate(record.nextDate)}`
                      : ""}
                  </p>
                </div>
              ))}
              {asset.maintenance.length === 0 && (
                <p className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-400">
                  {t("noMaintenance")}
                </p>
              )}
            </div>
          </div>
        </div>
        <button
          onClick={onEdit}
          className="mt-7 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-3.5 text-sm font-bold text-white"
        >
          <Pencil size={17} /> {t("editPassport")}
        </button>
      </motion.div>
    </motion.div>
  );
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-sm font-extrabold">{value}</p>
    </div>
  );
}
function Metric({
  icon,
  label,
  value,
  detail,
  tone,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  detail: string;
  tone: "indigo" | "emerald" | "amber" | "rose";
  onClick?: () => void;
}) {
  const { t } = useI18n();
  const tones = {
    indigo: "bg-indigo-50 text-indigo-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
  };
  const content = (
    <>
      <span
        className={`grid h-9 w-9 place-items-center rounded-xl sm:h-10 sm:w-10 ${tones[tone]}`}
      >
        {icon}
      </span>
      <p className="mt-4 line-clamp-2 text-[11px] font-bold leading-4 text-slate-400 sm:mt-5 sm:text-xs">
        {label}
      </p>
      <p className="mt-1 truncate text-lg font-extrabold tracking-tight sm:text-2xl">
        {value}
      </p>
      <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-4 text-slate-400 sm:text-[11px]">
        {detail}
      </p>
      {onClick && (
        <p className="mt-2 text-[9px] font-bold uppercase tracking-wider text-indigo-600 sm:mt-3 sm:text-[10px]">
          {t("seeDetails")}
        </p>
      )}
    </>
  );
  return onClick ? (
    <button
      onClick={onClick}
      className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm transition hover:border-indigo-200 hover:shadow-md sm:rounded-3xl sm:p-5"
    >
      {content}
    </button>
  ) : (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:rounded-3xl sm:p-5">
      {content}
    </div>
  );
}
