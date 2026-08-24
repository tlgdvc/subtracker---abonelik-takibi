import { useEffect, useMemo, useState } from "react";
import type {
  AssetDocument,
  HomeAsset,
  HomeBill,
  HomeSubscription,
  Household,
  MaintenanceRecord,
  PaymentRecord,
  ReminderPreferences,
  Currency,
} from "../types";
import { advanceToFuture, settleBill } from "./billing";
import { exportInventoryPdf } from "./report";
import { supabase } from "./supabase";

const STORAGE_KEY = "subly-home-memory-v2";
const MAX_IMPORT_BYTES = 12_000_000;
const MAX_RECORDS_PER_COLLECTION = 10_000;
const initialHouseholdId = "home-main";
const defaultPreferences: ReminderPreferences = {
  enabled: true,
  paymentDaysBefore: 7,
  warrantyDaysBefore: 60,
  maintenanceDaysBefore: 30,
};
export type CurrencyTotals = Record<Currency, number>;
const emptyCurrencyTotals = (): CurrencyTotals => ({ TRY: 0, USD: 0, EUR: 0 });
const addCurrencyAmount = (
  totals: CurrencyTotals,
  currency: Currency,
  amount: number,
) => ({ ...totals, [currency]: totals[currency] + amount });

export interface MemoryState {
  version: 4;
  households: Household[];
  assets: HomeAsset[];
  bills: HomeBill[];
  subscriptions: HomeSubscription[];
  paymentRecords: PaymentRecord[];
  preferences: ReminderPreferences;
}

export interface ImportResult {
  ok: boolean;
  message: "success" | "invalid";
}

const demoState: MemoryState = {
  version: 4,
  preferences: defaultPreferences,
  households: [
    {
      id: initialHouseholdId,
      name: "Ana Ev",
      type: "home",
      createdAt: "2026-01-01T10:00:00.000Z",
    },
  ],
  assets: [
    {
      id: "asset-tv",
      householdId: initialHouseholdId,
      name: "OLED Televizyon",
      brand: "LG",
      model: 'C4 55"',
      category: "Elektronik",
      room: "Salon",
      purchaseDate: "2025-11-12",
      purchasePrice: 64999,
      currency: "TRY",
      warrantyEndDate: "2027-11-12",
      serialNumber: "TV-C4-551827",
      status: "active",
      note: "Duvar montajı yapıldı.",
      documents: [],
      maintenance: [],
    },
    {
      id: "asset-laptop",
      householdId: initialHouseholdId,
      name: "MacBook Air",
      brand: "Apple",
      model: 'M3 15"',
      category: "Elektronik",
      room: "Çalışma odası",
      purchaseDate: "2025-08-03",
      purchasePrice: 51999,
      currency: "TRY",
      warrantyEndDate: "2026-08-03",
      serialNumber: "MBA-M3-9042",
      status: "active",
      note: "İş bilgisayarı.",
      documents: [],
      maintenance: [],
    },
    {
      id: "asset-robot",
      householdId: initialHouseholdId,
      name: "Robot Süpürge",
      brand: "Roborock",
      model: "Q8 Max",
      category: "Elektronik",
      room: "Salon",
      purchaseDate: "2025-04-21",
      purchasePrice: 14999,
      currency: "TRY",
      warrantyEndDate: "2027-04-21",
      status: "active",
      note: "Filtre değişimi 6 ayda bir.",
      documents: [],
      maintenance: [
        {
          id: "maintenance-filter",
          date: "2026-01-15",
          title: "Filtre değişimi",
          cost: 650,
          note: "Ana filtre yenilendi.",
          nextDate: "2026-07-30",
        },
      ],
    },
  ],
  bills: [
    {
      id: "bill-electricity",
      householdId: initialHouseholdId,
      name: "Elektrik",
      category: "Elektrik",
      amount: 842,
      currency: "TRY",
      dueDate: "2026-07-28",
      recurring: true,
      isPaid: false,
    },
    {
      id: "bill-internet",
      householdId: initialHouseholdId,
      name: "Ev interneti",
      category: "İnternet",
      amount: 650,
      currency: "TRY",
      dueDate: "2026-07-31",
      recurring: true,
      isPaid: false,
    },
  ],
  subscriptions: [
    {
      id: "sub-netflix",
      householdId: initialHouseholdId,
      service_name: "Netflix",
      price: 299,
      currency: "TRY",
      billing_day: 2,
      category: "Eğlence",
      billingCycle: "monthly",
      nextPaymentDate: "2026-08-02",
      active: true,
      note: "Aile paketi",
    },
  ],
  paymentRecords: [],
};

const emptyState: MemoryState = {
  version: 4,
  households: [],
  assets: [],
  bills: [],
  subscriptions: [],
  paymentRecords: [],
  preferences: defaultPreferences,
};

interface CloudHouseholdRow { id: string; name: string; kind: Household["type"]; created_at: string }
interface CloudAssetRow { id: string; household_id: string; name: string; category: HomeAsset["category"]; brand: string | null; model: string | null; room: string | null; purchase_date: string | null; purchase_price: number | string | null; currency: Currency; warranty_end_date: string | null; serial_number: string | null; status: HomeAsset["status"]; note: string | null }
interface CloudDocumentRow { id: string; asset_id: string; kind: AssetDocument["kind"]; file_name: string; storage_path: string; size_bytes: number | string; created_at: string }
interface CloudMaintenanceRow { id: string; asset_id: string; title: string; performed_on: string; next_due_on: string | null; cost: number | string | null; note: string | null }
interface CloudBillRow { id: string; household_id: string; name: string; category: HomeBill["category"]; amount: number | string; currency: Currency; due_date: string; recurring: boolean; is_paid: boolean; last_paid_at: string | null; note: string | null }
interface CloudSubscriptionRow { id: string; household_id: string; service_name: string; price: number | string; currency: Currency; category: HomeSubscription["category"]; billing_cycle: HomeSubscription["billingCycle"]; next_payment_date: string; active: boolean; note: string | null }
interface CloudPaymentRow { id: string; household_id: string; bill_id: string | null; bill_name: string; amount: number | string; currency: Currency; due_date: string; paid_at: string }
interface CloudPreferenceRow { enabled: boolean; payment_days_before: number; warranty_days_before: number; maintenance_days_before: number }

const nullable = <T>(value: T | null): T | undefined => value ?? undefined;
const numberValue = (value: number | string | null) => value === null ? undefined : Number(value);

async function loadCloudState(userId: string): Promise<MemoryState> {
  if (!supabase) return emptyState;
  const householdResult = await supabase.from("households").select("id,name,kind,created_at").order("created_at");
  if (householdResult.error) throw householdResult.error;
  let householdRows = (householdResult.data ?? []) as CloudHouseholdRow[];
  if (householdRows.length === 0) {
    const id = crypto.randomUUID();
    const created = await supabase.from("households").insert({ id, owner_user_id: userId, name: "Ana Ev", kind: "home" }).select("id,name,kind,created_at").single();
    if (created.error) throw created.error;
    householdRows = [created.data as CloudHouseholdRow];
  }
  const [assetResult, documentResult, maintenanceResult, billResult, subscriptionResult, paymentResult, preferenceResult] = await Promise.all([
    supabase.from("assets").select("*"),
    supabase.from("asset_documents").select("id,asset_id,kind,file_name,storage_path,size_bytes,created_at"),
    supabase.from("maintenance_records").select("*"),
    supabase.from("bills").select("*"),
    supabase.from("subscriptions").select("*"),
    supabase.from("payment_records").select("*").order("paid_at"),
    supabase.from("reminder_preferences").select("enabled,payment_days_before,warranty_days_before,maintenance_days_before").limit(1).maybeSingle(),
  ]);
  const firstError = [assetResult, documentResult, maintenanceResult, billResult, subscriptionResult, paymentResult, preferenceResult].find((result) => result.error)?.error;
  if (firstError) throw firstError;
  const documentRows = (documentResult.data ?? []) as CloudDocumentRow[];
  const documents = await Promise.all(documentRows.map(async (row): Promise<AssetDocument & { assetId: string }> => {
    const signed = await supabase.storage.from("asset-documents").createSignedUrl(row.storage_path, 3600);
    return { id: row.id, assetId: row.asset_id, name: row.file_name, kind: row.kind, size: Number(row.size_bytes), addedAt: row.created_at, dataUrl: signed.data?.signedUrl };
  }));
  const maintenanceRows = (maintenanceResult.data ?? []) as CloudMaintenanceRow[];
  const assets = ((assetResult.data ?? []) as CloudAssetRow[]).map((row): HomeAsset => ({
    id: row.id, householdId: row.household_id, name: row.name, category: row.category,
    brand: nullable(row.brand), model: nullable(row.model), room: nullable(row.room), purchaseDate: nullable(row.purchase_date),
    purchasePrice: numberValue(row.purchase_price), currency: row.currency, warrantyEndDate: nullable(row.warranty_end_date),
    serialNumber: nullable(row.serial_number), status: row.status, note: nullable(row.note),
    documents: documents.filter((item) => item.assetId === row.id).map(({ assetId: _assetId, ...item }) => item),
    maintenance: maintenanceRows.filter((item) => item.asset_id === row.id).map((item) => ({ id: item.id, title: item.title, date: item.performed_on, nextDate: nullable(item.next_due_on), cost: numberValue(item.cost), note: nullable(item.note) })),
  }));
  const preference = preferenceResult.data as CloudPreferenceRow | null;
  return {
    version: 4,
    households: householdRows.map((row) => ({ id: row.id, name: row.name, type: row.kind, createdAt: row.created_at })),
    assets,
    bills: ((billResult.data ?? []) as CloudBillRow[]).map((row) => ({ id: row.id, householdId: row.household_id, name: row.name, category: row.category, amount: Number(row.amount), currency: row.currency, dueDate: row.due_date, recurring: row.recurring, isPaid: row.is_paid, lastPaidAt: nullable(row.last_paid_at), note: nullable(row.note) })),
    subscriptions: ((subscriptionResult.data ?? []) as CloudSubscriptionRow[]).map((row) => ({ id: row.id, householdId: row.household_id, service_name: row.service_name, price: Number(row.price), currency: row.currency, billing_day: new Date(`${row.next_payment_date}T12:00:00`).getDate(), category: row.category, billingCycle: row.billing_cycle, nextPaymentDate: row.next_payment_date, active: row.active, note: nullable(row.note) })),
    paymentRecords: ((paymentResult.data ?? []) as CloudPaymentRow[]).map((row) => ({ id: row.id, householdId: row.household_id, billId: row.bill_id ?? "", billName: row.bill_name, amount: Number(row.amount), currency: row.currency, dueDate: row.due_date, paidAt: row.paid_at })),
    preferences: preference ? { enabled: preference.enabled, paymentDaysBefore: preference.payment_days_before, warrantyDaysBefore: preference.warranty_days_before, maintenanceDaysBefore: preference.maintenance_days_before } : defaultPreferences,
  };
}

const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const asArray = <T>(value: unknown): T[] =>
  Array.isArray(value) ? (value as T[]) : [];
const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  !Number.isNaN(new Date(`${value}T12:00:00`).getTime());
const isCurrency = (value: unknown): value is Currency =>
  value === "TRY" || value === "USD" || value === "EUR";
const isNonNegativeNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;
const isMaintenanceRecord = (value: unknown): value is MaintenanceRecord =>
  isObject(value) &&
  typeof value.id === "string" &&
  typeof value.title === "string" &&
  isIsoDate(value.date) &&
  (value.nextDate === undefined || isIsoDate(value.nextDate)) &&
  (value.cost === undefined || isNonNegativeNumber(value.cost));
const isSafeDocument = (value: unknown): value is AssetDocument => {
  if (
    !isObject(value) ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    typeof value.size !== "number" ||
    value.size < 0 ||
    value.size > 900_000 ||
    typeof value.addedAt !== "string"
  )
    return false;
  if (value.dataUrl === undefined) return true;
  return (
    typeof value.dataUrl === "string" &&
    value.dataUrl.length <= 1_250_000 &&
    /^(data:image\/(?:jpeg|png|webp);base64,|data:application\/pdf;base64,)/.test(
      value.dataUrl,
    )
  );
};
const toDateInput = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

const normalizeState = (value: unknown): MemoryState => {
  if (!isObject(value)) return demoState;
  const households = asArray<Household>(value.households).filter(
    (item) =>
      isObject(item) &&
      typeof item.id === "string" &&
      typeof item.name === "string" &&
      item.name.trim().length > 0 &&
      (item.type === "home" || item.type === "office" || item.type === "summer-house" || item.type === "other"),
  );
  const safeHouseholds =
    households.length > 0
      ? households
      : [
          {
            id: initialHouseholdId,
            name: "Ana Ev",
            type: "home" as const,
            createdAt: new Date().toISOString(),
          },
        ];
  const fallbackHouseholdId = safeHouseholds[0].id;
  const assets = asArray<HomeAsset>(value.assets)
    .filter(
      (item) =>
        isObject(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        (item.category === "Elektronik" || item.category === "Beyaz Eşya" || item.category === "Mutfak" || item.category === "Ulaşım" || item.category === "Ev" || item.category === "Spor" || item.category === "Diğer") &&
        (item.currency === undefined || isCurrency(item.currency)) &&
        (item.purchasePrice === undefined || isNonNegativeNumber(item.purchasePrice)),
    )
    .map((item) => ({
      ...item,
      householdId: item.householdId || fallbackHouseholdId,
      currency: item.currency || "TRY",
      status: item.status || "active",
      documents: Array.isArray(item.documents)
        ? item.documents.filter(isSafeDocument).slice(0, 5)
        : [],
      maintenance: Array.isArray(item.maintenance)
        ? item.maintenance.filter(isMaintenanceRecord)
        : [],
    }));
  const bills = asArray<HomeBill>(value.bills)
    .filter(
      (item) =>
        isObject(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string" &&
        item.name.trim().length > 0 &&
        isIsoDate(item.dueDate) &&
        isNonNegativeNumber(item.amount) &&
        (item.currency === undefined || isCurrency(item.currency)) &&
        typeof item.recurring === "boolean",
    )
    .map((item) => ({
      ...item,
      householdId: item.householdId || fallbackHouseholdId,
      currency: item.currency || "TRY",
      isPaid: Boolean(item.isPaid),
    }));
  const subscriptions = asArray<HomeSubscription>(value.subscriptions)
    .filter(
      (item) =>
        isObject(item) &&
        typeof item.id === "string" &&
        typeof item.service_name === "string" &&
        item.service_name.trim().length > 0 &&
        isIsoDate(item.nextPaymentDate) &&
        isNonNegativeNumber(item.price) &&
        isCurrency(item.currency) &&
        (item.billingCycle === "monthly" || item.billingCycle === "yearly" || item.billingCycle === "weekly" || item.billingCycle === "quarterly") &&
        typeof item.active === "boolean",
    )
    .map((item) => ({
      ...item,
      householdId: item.householdId || fallbackHouseholdId,
      nextPaymentDate: item.active
        ? advanceToFuture(item.nextPaymentDate, item.billingCycle)
        : item.nextPaymentDate,
    }));
  const paymentRecords = asArray<PaymentRecord>(value.paymentRecords).filter(
    (item) =>
      isObject(item) &&
      typeof item.id === "string" &&
      typeof item.householdId === "string" &&
      typeof item.billId === "string" &&
      typeof item.billName === "string" &&
      typeof item.amount === "number" &&
      item.amount >= 0 &&
      (item.currency === "TRY" || item.currency === "USD" || item.currency === "EUR") &&
      isIsoDate(item.dueDate) &&
      typeof item.paidAt === "string",
  );
  const supplied = isObject(value.preferences) ? value.preferences : {};
  const preferences: ReminderPreferences = {
    enabled:
      typeof supplied.enabled === "boolean"
        ? supplied.enabled
        : defaultPreferences.enabled,
    paymentDaysBefore:
      typeof supplied.paymentDaysBefore === "number"
        ? Math.max(0, Math.min(365, supplied.paymentDaysBefore))
        : defaultPreferences.paymentDaysBefore,
    warrantyDaysBefore:
      typeof supplied.warrantyDaysBefore === "number"
        ? Math.max(0, Math.min(365, supplied.warrantyDaysBefore))
        : defaultPreferences.warrantyDaysBefore,
    maintenanceDaysBefore:
      typeof supplied.maintenanceDaysBefore === "number"
        ? Math.max(0, Math.min(365, supplied.maintenanceDaysBefore))
        : defaultPreferences.maintenanceDaysBefore,
  };
  return {
    version: 4,
    households: safeHouseholds,
    assets,
    bills,
    subscriptions,
    paymentRecords,
    preferences,
  };
};

const loadState = (): MemoryState => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? normalizeState(JSON.parse(raw) as unknown) : demoState;
  } catch {
    return demoState;
  }
};

const download = (name: string, content: string, type: string) => {
  const blob = new Blob([content], { type });
  const href = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = href;
  anchor.download = name;
  anchor.click();
  URL.revokeObjectURL(href);
};

export function useHomeMemory(userId?: string) {
  const cloudMode = Boolean(userId && supabase);
  const [state, setState] = useState<MemoryState>(() => cloudMode ? emptyState : loadState());
  const [storageError, setStorageError] = useState(false);
  const [cloudLoading, setCloudLoading] = useState(cloudMode);
  const [cloudError, setCloudError] = useState<string>();
  const [activeHouseholdId, setActiveHouseholdId] = useState(
    () => cloudMode ? "" : loadState().households[0]?.id ?? initialHouseholdId,
  );

  useEffect(() => {
    if (!cloudMode || !userId) return;
    let active = true;
    setCloudLoading(true);
    void loadCloudState(userId).then((next) => {
      if (!active) return;
      setState(next);
      setActiveHouseholdId(next.households[0]?.id ?? "");
      setCloudError(undefined);
    }).catch(() => active && setCloudError("cloud_load_failed")).finally(() => active && setCloudLoading(false));
    return () => { active = false; };
  }, [cloudMode, userId]);

  useEffect(() => {
    if (!state.households.some((item) => item.id === activeHouseholdId)) {
      setActiveHouseholdId(state.households[0]?.id ?? initialHouseholdId);
    }
  }, [activeHouseholdId, state.households]);

  const assets = state.assets.filter(
    (item) => item.householdId === activeHouseholdId,
  );
  const bills = state.bills.filter(
    (item) => item.householdId === activeHouseholdId,
  );
  const subscriptions = state.subscriptions.filter(
    (item) => item.householdId === activeHouseholdId,
  );
  const daysUntil = (value?: string) =>
    value
      ? Math.ceil(
          (new Date(`${value}T12:00:00`).getTime() - new Date().getTime()) /
            86_400_000,
        )
      : null;
  const warrantyAlerts = state.preferences.enabled
    ? assets.filter((item) => {
        const days = daysUntil(item.warrantyEndDate);
        return (
          days !== null &&
          days >= 0 &&
          days <= state.preferences.warrantyDaysBefore
        );
      })
    : [];
  const maintenanceAlerts = state.preferences.enabled
    ? assets.flatMap((asset) =>
        asset.maintenance
          .filter((record) => {
            const days = daysUntil(record.nextDate);
            return (
              days !== null &&
              days >= 0 &&
              days <= state.preferences.maintenanceDaysBefore
            );
          })
          .map((record) => ({ asset, record })),
      )
    : [];
  const paymentAlerts = state.preferences.enabled
    ? bills.filter((item) => {
        if (item.isPaid) return false;
        const days = daysUntil(item.dueDate);
        return days !== null && days <= state.preferences.paymentDaysBefore;
      })
    : [];
  const subscriptionAlerts = state.preferences.enabled
    ? subscriptions.filter((item) => {
        if (!item.active) return false;
        const days = daysUntil(item.nextPaymentDate);
        return (
          days !== null &&
          days >= 0 &&
          days <= state.preferences.paymentDaysBefore
        );
      })
    : [];

  const totals = useMemo(
    () => ({
      totalAssetValues: assets.reduce(
        (sum, item) =>
          addCurrencyAmount(sum, item.currency, item.purchasePrice ?? 0),
        emptyCurrencyTotals(),
      ),
      unpaidBillTotals: bills
        .filter((item) => !item.isPaid)
        .reduce(
          (sum, item) => addCurrencyAmount(sum, item.currency, item.amount),
          emptyCurrencyTotals(),
        ),
      monthlySubscriptionTotals: subscriptions
        .filter((item) => item.active)
        .reduce((sum, item) => {
          let monthly = item.price;
          if (item.billingCycle === "yearly") monthly = item.price / 12;
          if (item.billingCycle === "quarterly") monthly = item.price / 3;
          if (item.billingCycle === "weekly") monthly = (item.price * 52) / 12;
          return addCurrencyAmount(sum, item.currency, monthly);
        }, emptyCurrencyTotals()),
    }),
    [assets, bills, subscriptions],
  );

  const persist = (next: MemoryState) => {
    if (cloudMode) return true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setStorageError(false);
      return true;
    } catch {
      setStorageError(true);
      return false;
    }
  };
  const commit = (updater: (current: MemoryState) => MemoryState) =>
    setState((current) => {
      const next = updater(current);
      return persist(next) ? next : current;
    });
  const cloudTask = (task: PromiseLike<{ error: { message: string } | null }>) => {
    if (!cloudMode) return;
    void Promise.resolve(task).then(({ error }) => setCloudError(error ? "cloud_save_failed" : undefined)).catch(() => setCloudError("cloud_save_failed"));
  };
  const addHousehold = (name: string) => {
    const item: Household = {
      id: cloudMode ? crypto.randomUUID() : newId("home"),
      name: name.trim(),
      type: "home",
      createdAt: new Date().toISOString(),
    };
    commit((current) => ({
      ...current,
      households: [...current.households, item],
    }));
    setActiveHouseholdId(item.id);
    if (cloudMode && userId && supabase) cloudTask(supabase.from("households").insert({ id: item.id, owner_user_id: userId, name: item.name, kind: item.type }));
  };
  const updateHousehold = (id: string, name: string) => {
    commit((current) => ({
      ...current,
      households: current.households.map((item) =>
        item.id === id ? { ...item, name: name.trim() } : item,
      ),
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("households").update({ name: name.trim() }).eq("id", id));
  };
  const removeHousehold = (id: string, moveToId: string) => {
    if (state.households.length <= 1 || id === moveToId) return false;
    commit((current) => ({
      ...current,
      households: current.households.filter((item) => item.id !== id),
      assets: current.assets.map((item) =>
        item.householdId === id ? { ...item, householdId: moveToId } : item,
      ),
      bills: current.bills.map((item) =>
        item.householdId === id ? { ...item, householdId: moveToId } : item,
      ),
      subscriptions: current.subscriptions.map((item) =>
        item.householdId === id ? { ...item, householdId: moveToId } : item,
      ),
      paymentRecords: current.paymentRecords.map((item) =>
        item.householdId === id ? { ...item, householdId: moveToId } : item,
      ),
    }));
    if (activeHouseholdId === id) setActiveHouseholdId(moveToId);
    if (cloudMode && supabase) {
      cloudTask(supabase.rpc("move_household_records", {
        source_household_id: id,
        target_household_id: moveToId,
      }));
    }
    return true;
  };
  const saveAsset = (asset: HomeAsset) => {
    commit((current) => ({
      ...current,
      assets: current.assets.some((item) => item.id === asset.id)
        ? current.assets.map((item) => (item.id === asset.id ? asset : item))
        : [...current.assets, asset],
    }));
    if (cloudMode && supabase) {
      void (async () => {
        const { error } = await supabase.from("assets").upsert({ id: asset.id, household_id: asset.householdId, name: asset.name, category: asset.category, brand: asset.brand ?? null, model: asset.model ?? null, room: asset.room ?? null, purchase_date: asset.purchaseDate ?? null, purchase_price: asset.purchasePrice ?? null, currency: asset.currency, warranty_end_date: asset.warrantyEndDate ?? null, serial_number: asset.serialNumber ?? null, status: asset.status, note: asset.note ?? null });
        if (error) { setCloudError("cloud_save_failed"); return; }
        for (const document of asset.documents.filter((item) => item.dataUrl?.startsWith("data:"))) {
          const blob = await fetch(document.dataUrl!).then((response) => response.blob());
          const safeName = document.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100);
          const path = `${asset.householdId}/${asset.id}/${document.id}-${safeName}`;
          const upload = await supabase.storage.from("asset-documents").upload(path, blob, { contentType: blob.type, upsert: false });
          if (upload.error) { setCloudError("cloud_document_failed"); continue; }
          const metadata = await supabase.from("asset_documents").upsert({ id: document.id, asset_id: asset.id, household_id: asset.householdId, kind: document.kind, file_name: document.name, storage_path: path, mime_type: blob.type, size_bytes: document.size });
          if (metadata.error) setCloudError("cloud_document_failed");
        }
      })();
    }
  };
  const removeAsset = (id: string) => {
    commit((current) => ({
      ...current,
      assets: current.assets.filter((item) => item.id !== id),
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("assets").delete().eq("id", id));
  };
  const addMaintenance = (assetId: string, record: MaintenanceRecord) => {
    commit((current) => ({
      ...current,
      assets: current.assets.map((item) =>
        item.id === assetId
          ? { ...item, maintenance: [...item.maintenance, record] }
          : item,
      ),
    }));
    const asset = state.assets.find((item) => item.id === assetId);
    if (cloudMode && supabase && asset) cloudTask(supabase.from("maintenance_records").insert({ id: record.id, asset_id: assetId, household_id: asset.householdId, title: record.title, performed_on: record.date, next_due_on: record.nextDate ?? null, cost: record.cost ?? null, currency: asset.currency, note: record.note ?? null }));
  };
  const saveBill = (bill: HomeBill) => {
    commit((current) => ({
      ...current,
      bills: current.bills.some((item) => item.id === bill.id)
        ? current.bills.map((item) => (item.id === bill.id ? bill : item))
        : [...current.bills, bill],
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("bills").upsert({ id: bill.id, household_id: bill.householdId, name: bill.name, category: bill.category, amount: bill.amount, currency: bill.currency, due_date: bill.dueDate, recurring: bill.recurring, is_paid: bill.isPaid, last_paid_at: bill.lastPaidAt ?? null, note: bill.note ?? null }));
  };
  const removeBill = (id: string) => {
    commit((current) => ({
      ...current,
      bills: current.bills.filter((item) => item.id !== id),
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("bills").delete().eq("id", id));
  };
  const toggleBill = (id: string) => {
    const originalBill = state.bills.find((item) => item.id === id);
    const paidAt = new Date().toISOString();
    const paymentId = crypto.randomUUID();
    commit((current) => {
      const bill = current.bills.find((item) => item.id === id);
      if (!bill) return current;
      if (bill.isPaid) {
        return {
          ...current,
          bills: current.bills.map((item) =>
            item.id === id
              ? { ...item, isPaid: false, lastPaidAt: undefined }
              : item,
          ),
        };
      }
      const settled = settleBill(
        bill,
        paidAt,
        paymentId,
      );
      return {
        ...current,
        bills: current.bills.map((item) =>
          item.id === id ? settled.bill : item,
        ),
        paymentRecords: [...current.paymentRecords, settled.payment],
      };
    });
    if (cloudMode && supabase && originalBill) {
      if (originalBill.isPaid) {
        cloudTask(supabase.from("bills").update({ is_paid: false, last_paid_at: null }).eq("id", id));
      } else {
        const settled = settleBill(originalBill, paidAt, paymentId);
        cloudTask(supabase.rpc("settle_bill", {
          target_bill_id: id,
          target_payment_id: settled.payment.id,
          target_paid_at: settled.payment.paidAt,
          target_next_due_date: settled.bill.dueDate,
          target_next_paid_state: settled.bill.isPaid,
        }));
      }
    }
  };
  const saveSubscription = (subscription: HomeSubscription) => {
    const normalizedSubscription = {
      ...subscription,
      nextPaymentDate: subscription.active ? advanceToFuture(subscription.nextPaymentDate, subscription.billingCycle) : subscription.nextPaymentDate,
    };
    commit((current) => ({
      ...current,
      subscriptions: current.subscriptions.some(
        (item) => item.id === subscription.id,
      )
        ? current.subscriptions.map((item) =>
            item.id === subscription.id
              ? {
                  ...subscription,
                  nextPaymentDate: subscription.active
                    ? advanceToFuture(
                        subscription.nextPaymentDate,
                        subscription.billingCycle,
                      )
                    : subscription.nextPaymentDate,
                }
              : item,
          )
        : [
            ...current.subscriptions,
            {
              ...subscription,
              nextPaymentDate: subscription.active
                ? advanceToFuture(
                    subscription.nextPaymentDate,
                    subscription.billingCycle,
                  )
                : subscription.nextPaymentDate,
            },
          ],
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("subscriptions").upsert({ id: normalizedSubscription.id, household_id: normalizedSubscription.householdId, service_name: normalizedSubscription.service_name, price: normalizedSubscription.price, currency: normalizedSubscription.currency, category: normalizedSubscription.category, billing_cycle: normalizedSubscription.billingCycle, next_payment_date: normalizedSubscription.nextPaymentDate, active: normalizedSubscription.active, note: normalizedSubscription.note ?? null }));
  };
  const removeSubscription = (id: string) => {
    commit((current) => ({
      ...current,
      subscriptions: current.subscriptions.filter((item) => item.id !== id),
    }));
    if (cloudMode && supabase) cloudTask(supabase.from("subscriptions").delete().eq("id", id));
  };
  const updatePreferences = (next: Partial<ReminderPreferences>) => {
    const updated = { ...state.preferences, ...next };
    commit((current) => ({
      ...current,
      preferences: { ...current.preferences, ...next },
    }));
    if (cloudMode && userId && supabase && activeHouseholdId) cloudTask(supabase.from("reminder_preferences").upsert({ user_id: userId, household_id: activeHouseholdId, enabled: updated.enabled, payment_days_before: updated.paymentDaysBefore, warranty_days_before: updated.warrantyDaysBefore, maintenance_days_before: updated.maintenanceDaysBefore, timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || "Europe/Istanbul" }));
  };
  const exportJson = () =>
    download(
      `subly-yedek-${toDateInput(new Date())}.json`,
      JSON.stringify(state, null, 2),
      "application/json",
    );
  const importJson = async (file: File): Promise<ImportResult> => {
    try {
      if (file.size > MAX_IMPORT_BYTES)
        return { ok: false, message: "invalid" };
      const parsed = JSON.parse(await file.text()) as unknown;
      if (
        !isObject(parsed) ||
        !Array.isArray(parsed.households) ||
        !Array.isArray(parsed.assets) ||
        !Array.isArray(parsed.bills) ||
        !Array.isArray(parsed.subscriptions) ||
        (parsed.paymentRecords !== undefined && !Array.isArray(parsed.paymentRecords)) ||
        parsed.households.length === 0 ||
        parsed.households.length > MAX_RECORDS_PER_COLLECTION ||
        parsed.assets.length > MAX_RECORDS_PER_COLLECTION ||
        parsed.bills.length > MAX_RECORDS_PER_COLLECTION ||
        parsed.subscriptions.length > MAX_RECORDS_PER_COLLECTION
        || (Array.isArray(parsed.paymentRecords) && parsed.paymentRecords.length > MAX_RECORDS_PER_COLLECTION)
      ) {
        return { ok: false, message: "invalid" };
      }
      const normalized = normalizeState(parsed);
      const householdIds = new Set(
        normalized.households.map((item) => item.id),
      );
      const allRecordsAccepted =
        normalized.households.length === parsed.households.length &&
        normalized.assets.length === parsed.assets.length &&
        normalized.bills.length === parsed.bills.length &&
        normalized.subscriptions.length === parsed.subscriptions.length;
      const allPaymentsAccepted =
        !Array.isArray(parsed.paymentRecords) ||
        normalized.paymentRecords.length === parsed.paymentRecords.length;
      const allDocumentsAccepted = parsed.assets.every(
        (item, index) =>
          isObject(item) &&
          Array.isArray(item.documents) &&
          normalized.assets[index]?.documents.length === item.documents.length,
      );
      const linksAreValid =
        normalized.assets.every((item) => householdIds.has(item.householdId)) &&
        normalized.bills.every((item) => householdIds.has(item.householdId)) &&
        normalized.subscriptions.every((item) =>
          householdIds.has(item.householdId),
        );
      if (!allRecordsAccepted || !allPaymentsAccepted || !allDocumentsAccepted || !linksAreValid) {
        return { ok: false, message: "invalid" };
      }
      if (!persist(normalized)) return { ok: false, message: "invalid" };
      setState(normalized);
      setActiveHouseholdId(normalized.households[0].id);
      return { ok: true, message: "success" };
    } catch {
      return { ok: false, message: "invalid" };
    }
  };
  const exportCsv = () => {
    const lang = document.documentElement.lang;
    const labels =
      lang === "en"
        ? {
            type: "Type",
            name: "Name",
            category: "Category",
            amount: "Amount",
            date: "Date",
            asset: "Product",
            bill: "Bill",
            subscription: "Subscription",
          }
        : lang === "es"
          ? {
              type: "Tipo",
              name: "Nombre",
              category: "Categoría",
              amount: "Importe",
              date: "Fecha",
              asset: "Producto",
              bill: "Factura",
              subscription: "Suscripción",
            }
          : {
              type: "Tür",
              name: "Ad",
              category: "Kategori",
              amount: "Tutar",
              date: "Tarih",
              asset: "Ürün",
              bill: "Fatura",
              subscription: "Abonelik",
            };
    const rows = [
      [labels.type, labels.name, labels.category, labels.amount, labels.date],
      ...assets.map((item) => [
        labels.asset,
        item.name,
        item.category,
        item.purchasePrice ?? "",
        item.purchaseDate ?? "",
      ]),
      ...bills.map((item) => [
        labels.bill,
        item.name,
        item.category,
        item.amount,
        item.dueDate,
      ]),
      ...subscriptions.map((item) => [
        labels.subscription,
        item.service_name,
        item.category,
        item.price,
        item.nextPaymentDate,
      ]),
    ];
    const content = rows
      .map((row) =>
        row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","),
      )
      .join("\n");
    download(
      `subly-veriler-${toDateInput(new Date())}.csv`,
      `\uFEFF${content}`,
      "text/csv;charset=utf-8",
    );
  };
  const exportPdf = () => {
    const lang = document.documentElement.lang === "en" ? "en" : document.documentElement.lang === "es" ? "es" : "tr";
    const home = state.households.find((item) => item.id === activeHouseholdId);
    return exportInventoryPdf(home, assets, lang);
  };
  const resetDemo = () => {
    if (persist(demoState)) {
      setState(demoState);
      setActiveHouseholdId(demoState.households[0].id);
    }
  };

  return {
    state,
    storageError,
    cloudMode,
    cloudLoading,
    cloudError,
    activeHouseholdId,
    setActiveHouseholdId,
    assets,
    bills,
    subscriptions,
    paymentRecords: state.paymentRecords.filter(
      (item) => item.householdId === activeHouseholdId,
    ),
    warrantyAlerts,
    maintenanceAlerts,
    paymentAlerts,
    subscriptionAlerts,
    ...totals,
    addHousehold,
    updateHousehold,
    removeHousehold,
    saveAsset,
    removeAsset,
    addMaintenance,
    saveBill,
    removeBill,
    toggleBill,
    saveSubscription,
    removeSubscription,
    updatePreferences,
    exportJson,
    importJson,
    exportCsv,
    exportPdf,
    resetDemo,
  };
}
