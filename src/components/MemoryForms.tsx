import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { FileUp, Plus, Save, Trash2, X } from "lucide-react";
import type {
  AssetCategory,
  AssetDocument,
  BillCategory,
  Category,
  Currency,
  HomeAsset,
  HomeBill,
  HomeSubscription,
  Household,
  MaintenanceRecord,
} from "../types";
import { domainLabel, useI18n } from "../lib/i18n";

const assetCategories: AssetCategory[] = [
  "Elektronik",
  "Beyaz Eşya",
  "Mutfak",
  "Ulaşım",
  "Ev",
  "Spor",
  "Diğer",
];
const billCategories: BillCategory[] = [
  "Elektrik",
  "Su",
  "Doğalgaz",
  "İnternet",
  "Telefon",
  "Aidat",
  "Diğer",
];
const subscriptionCategories: Category[] = [
  "Eğlence",
  "Yaşam",
  "Eğitim",
  "Teknoloji",
  "Sağlık",
  "İş",
  "Diğer",
];
const allowedDocumentTypes = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);
const maxDocumentCount = 5;
const maxDocumentBytes = 3_000_000;

const readAsDataUrl = (value: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(value);
  });

const prepareFile = async (file: File) => {
  if (!file.type.startsWith("image/")) {
    return { dataUrl: await readAsDataUrl(file), size: file.size, name: file.name };
  }
  try {
    const source = await readAsDataUrl(file);
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = reject;
      element.src = source;
    });
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas.getContext("2d")?.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.82),
    );
    if (!blob) return { dataUrl: source, size: file.size, name: file.name };
    return {
      dataUrl: await readAsDataUrl(blob),
      size: blob.size,
      name: file.name.replace(/\.[^.]+$/, "") + ".jpg",
    };
  } catch {
    return { dataUrl: await readAsDataUrl(file), size: file.size, name: file.name };
  }
};

function Modal({
  title,
  eyebrow,
  children,
  onClose,
}: {
  title: string;
  eyebrow: string;
  children: ReactNode;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  useEffect(() => {
    previousFocus.current = document.activeElement as HTMLElement | null;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href]',
        ),
      );
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      previousFocus.current?.focus();
    };
  }, [onClose]);
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/60 pt-10 backdrop-blur-sm sm:grid sm:place-items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      onMouseDown={(event) => event.target === event.currentTarget && onClose()}
    >
      <motion.div
        ref={dialogRef}
        initial={{ y: 24, scale: 0.98 }}
        animate={{ y: 0, scale: 1 }}
        exit={{ y: 24, scale: 0.98 }}
        className="max-h-[calc(100dvh-2.5rem)] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-h-[92vh] sm:rounded-3xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-indigo-600 sm:text-xs">
              {eyebrow}
            </p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight sm:text-2xl">
              {title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-500"
            aria-label={t("close")}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </motion.div>
    </motion.div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block text-xs font-bold text-slate-600">
      <span className="mb-2 block">{label}</span>
      {children}
    </label>
  );
}

export function AssetForm({
  householdId,
  households,
  initial,
  onSave,
  onClose,
}: {
  householdId: string;
  households: Household[];
  initial?: HomeAsset;
  onSave: (asset: HomeAsset) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const optionalDetails =
    lang === "tr"
      ? {
          title: "Garanti, belge ve diğer detaylar",
          hint: "İsteğe bağlı · şimdi veya daha sonra ekleyebilirsiniz",
        }
      : lang === "es"
        ? {
            title: "Garantía, documentos y otros detalles",
            hint: "Opcional · puedes añadirlos ahora o más adelante",
          }
        : {
            title: "Warranty, documents and other details",
            hint: "Optional · add them now or later",
          };
  const [value, setValue] = useState<HomeAsset>(
    initial ?? {
      id: crypto.randomUUID(),
      householdId,
      name: "",
      category: "Elektronik",
      currency: "TRY",
      status: "active",
      documents: [],
      maintenance: [],
    },
  );
  const set = <K extends keyof HomeAsset>(key: K, next: HomeAsset[K]) =>
    setValue((current) => ({ ...current, [key]: next }));
  const addFiles = async (files: FileList | null) => {
    if (!files) return;
    const additions: AssetDocument[] = [];
    for (const file of Array.from(files)) {
      if (!allowedDocumentTypes.has(file.type)) continue;
      const prepared = await prepareFile(file);
      const currentBytes = [...value.documents, ...additions].reduce(
        (sum, item) => sum + item.size,
        0,
      );
      if (
        value.documents.length + additions.length >= maxDocumentCount ||
        prepared.size > 900_000 ||
        currentBytes + prepared.size > maxDocumentBytes
      )
        continue;
      additions.push({
        id: crypto.randomUUID(),
        name: prepared.name,
        kind: file.type.startsWith("image/") ? "photo" : "other",
        size: prepared.size,
        addedAt: new Date().toISOString(),
        dataUrl: prepared.dataUrl,
      });
    }
    set("documents", [...value.documents, ...additions]);
  };
  return (
    <Modal
      title={initial ? t("editProduct") : t("addProductTitle")}
      eyebrow={t("digitalPassport")}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onSave({ ...value, name: value.name.trim() });
        }}
        className="space-y-4"
      >
        <Field label={t("productName")}>
          <input
            autoFocus
            required
            value={value.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder={t("productPlaceholder")}
            className="input"
          />
        </Field>
        <Field label={t("category")}>
          <select
            value={value.category}
            onChange={(e) => set("category", e.target.value as AssetCategory)}
            className="input"
          >
            {assetCategories.map((item) => (
              <option key={item} value={item}>
                {domainLabel(item, lang)}
              </option>
            ))}
          </select>
        </Field>
        <details
          open={Boolean(initial)}
          className="group rounded-2xl border border-slate-200 bg-slate-50/70"
        >
          <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 marker:content-none">
            <span>
              <span className="block text-sm font-extrabold text-slate-800">
                {optionalDetails.title}
              </span>
              <span className="mt-0.5 block text-[11px] font-semibold text-slate-400">
                {optionalDetails.hint}
              </span>
            </span>
            <Plus className="shrink-0 text-indigo-600 transition group-open:rotate-45" size={18} />
          </summary>
          <div className="space-y-4 border-t border-slate-200 p-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("brand")}>
            <input
              value={value.brand ?? ""}
              onChange={(e) => set("brand", e.target.value)}
              placeholder="Samsung"
              className="input"
            />
          </Field>
          <Field label={t("model")}>
            <input
              value={value.model ?? ""}
              onChange={(e) => set("model", e.target.value)}
              placeholder="QLED 55"
              className="input"
            />
          </Field>
        </div>
        <div>
          <Field label={t("room")}>
            <input
              value={value.room ?? ""}
              onChange={(e) => set("room", e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <Field label={domainLabel("Ev", lang)}>
          <select
            value={value.householdId}
            onChange={(e) => set("householdId", e.target.value)}
            className="input"
          >
            {households.map((item) => (
              <option key={item.id} value={item.id}>
                {domainLabel(item.name, lang)}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("purchaseDate")}>
            <input
              type="date"
              value={value.purchaseDate ?? ""}
              onChange={(e) => set("purchaseDate", e.target.value)}
              className="input"
            />
          </Field>
          <Field label={t("purchaseValue")}>
            <input
              type="number"
              min="0"
              step="0.01"
              value={value.purchasePrice ?? ""}
              onChange={(e) =>
                set(
                  "purchasePrice",
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              className="input"
            />
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("warrantyEnd")}>
            <input
              type="date"
              value={value.warrantyEndDate ?? ""}
              onChange={(e) => set("warrantyEndDate", e.target.value)}
              className="input"
            />
          </Field>
          <Field label={t("serialNumber")}>
            <input
              value={value.serialNumber ?? ""}
              onChange={(e) => set("serialNumber", e.target.value)}
              placeholder={t("optional")}
              className="input"
            />
          </Field>
        </div>
        <Field label={t("note")}>
          <textarea
            value={value.note ?? ""}
            onChange={(e) => set("note", e.target.value)}
            rows={3}
            placeholder={t("notePlaceholder")}
            className="input resize-none"
          />
        </Field>
        <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-extrabold">
                {t("addFile")}
              </span>
              <span className="text-xs text-slate-400">{t("fileLimit")}</span>
            </span>
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-white text-indigo-600">
              <FileUp size={18} />
            </span>
            <input
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,application/pdf"
              className="hidden"
              onChange={(e) => void addFiles(e.target.files)}
            />
          </label>
          <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl bg-white text-xs font-bold text-indigo-700 sm:hidden">
            <FileUp size={16} />
            {t("takePhoto")}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              className="hidden"
              onChange={(e) => void addFiles(e.target.files)}
            />
          </label>
          {value.documents.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-slate-200 pt-3">
              {value.documents.map((document) => (
                <div
                  key={document.id}
                  className="flex items-center gap-2 text-xs"
                >
                  <span className="min-w-0 flex-1 truncate font-bold">
                    {document.name}
                  </span>
                  <button
                    type="button"
                    aria-label={t("delete")}
                    onClick={() =>
                      set(
                        "documents",
                        value.documents.filter(
                          (item) => item.id !== document.id,
                        ),
                      )
                    }
                    className="grid h-11 w-11 place-items-center text-rose-500"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
          </div>
        </details>
        <button
          disabled={!value.name.trim()}
          className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-bold text-white disabled:opacity-40"
        >
          <Save size={18} /> {t("saveProduct")}
        </button>
      </form>
    </Modal>
  );
}

export function BillForm({
  householdId,
  initial,
  onSave,
  onClose,
}: {
  householdId: string;
  initial?: HomeBill;
  onSave: (bill: HomeBill) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [value, setValue] = useState<HomeBill>(
    initial ?? {
      id: crypto.randomUUID(),
      householdId,
      name: "",
      category: "Elektrik",
      amount: 0,
      currency: "TRY",
      dueDate: new Date().toISOString().slice(0, 10),
      isPaid: false,
      recurring: true,
    },
  );
  const set = <K extends keyof HomeBill>(key: K, next: HomeBill[K]) =>
    setValue((current) => ({ ...current, [key]: next }));
  return (
    <Modal
      title={initial ? t("editBill") : t("newBill")}
      eyebrow={t("payments")}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({ ...value, householdId, name: value.name.trim() });
        }}
        className="space-y-4"
      >
        <Field label={t("billName")}>
          <input
            required
            autoFocus
            value={value.name}
            onChange={(e) => set("name", e.target.value)}
            placeholder={t("billPlaceholder")}
            className="input"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("category")}>
            <select
              value={value.category}
              onChange={(e) => set("category", e.target.value as BillCategory)}
              className="input"
            >
              {billCategories.map((item) => (
                <option key={item} value={item}>
                  {domainLabel(item, lang)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("amount")}>
            <input
              required
              inputMode="decimal"
              type="number"
              min="0"
              step="0.01"
              value={value.amount || ""}
              onChange={(e) => set("amount", Number(e.target.value))}
              className="input"
            />
          </Field>
        </div>
        <Field label={t("dueDate")}>
          <input
            required
            type="date"
            value={value.dueDate}
            onChange={(e) => set("dueDate", e.target.value)}
            className="input"
          />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Toggle
            checked={value.recurring}
            onChange={(checked) => set("recurring", checked)}
            label={t("repeatsMonthly")}
          />
          <Toggle
            checked={value.isPaid}
            onChange={(checked) => set("isPaid", checked)}
            label={t("billPaid")}
          />
        </div>
        <Field label={t("note")}>
          <textarea
            value={value.note ?? ""}
            onChange={(e) => set("note", e.target.value)}
            rows={3}
            className="input resize-none"
          />
        </Field>
        <SaveButton />
      </form>
    </Modal>
  );
}

export function SubscriptionForm({
  householdId,
  initial,
  onSave,
  onClose,
}: {
  householdId: string;
  initial?: HomeSubscription;
  onSave: (item: HomeSubscription) => void;
  onClose: () => void;
}) {
  const { t, lang } = useI18n();
  const [value, setValue] = useState<HomeSubscription>(
    initial ?? {
      id: crypto.randomUUID(),
      householdId,
      service_name: "",
      price: 0,
      currency: "TRY",
      billing_day: new Date().getDate(),
      category: "Eğlence",
      billingCycle: "monthly",
      nextPaymentDate: new Date().toISOString().slice(0, 10),
      active: true,
    },
  );
  const set = <K extends keyof HomeSubscription>(
    key: K,
    next: HomeSubscription[K],
  ) => setValue((current) => ({ ...current, [key]: next }));
  return (
    <Modal
      title={initial ? t("editSubscription") : t("newSubscription")}
      eyebrow={t("regularPayments")}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            ...value,
            householdId,
            service_name: value.service_name.trim(),
            billing_day: new Date(value.nextPaymentDate).getDate(),
          });
        }}
        className="space-y-4"
      >
        <Field label={t("serviceName")}>
          <input
            required
            autoFocus
            value={value.service_name}
            onChange={(e) => set("service_name", e.target.value)}
            placeholder={t("servicePlaceholder")}
            className="input"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("amount")}>
            <input
              required
              inputMode="decimal"
              type="number"
              min="0"
              step="0.01"
              value={value.price || ""}
              onChange={(e) => set("price", Number(e.target.value))}
              className="input"
            />
          </Field>
          <Field label={t("currency")}>
            <select
              value={value.currency}
              onChange={(e) => set("currency", e.target.value as Currency)}
              className="input"
            >
              <option>TRY</option>
              <option>USD</option>
              <option>EUR</option>
            </select>
          </Field>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("period")}>
            <select
              value={value.billingCycle}
              onChange={(e) =>
                set(
                  "billingCycle",
                  e.target.value as HomeSubscription["billingCycle"],
                )
              }
              className="input"
            >
              <option value="monthly">{t("monthly")}</option>
              <option value="yearly">{t("yearly")}</option>
              <option value="quarterly">{t("quarterly")}</option>
              <option value="weekly">{t("weekly")}</option>
            </select>
          </Field>
          <Field label={t("nextPayment")}>
            <input
              required
              type="date"
              value={value.nextPaymentDate}
              onChange={(e) => set("nextPaymentDate", e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <Field label={t("category")}>
          <select
            value={value.category}
            onChange={(e) => set("category", e.target.value as Category)}
            className="input"
          >
            {subscriptionCategories.map((item) => (
              <option key={item} value={item}>
                {domainLabel(item, lang)}
              </option>
            ))}
          </select>
        </Field>
        <Toggle
          checked={value.active}
          onChange={(checked) => set("active", checked)}
          label={t("activeSubscriptionToggle")}
        />
        <SaveButton />
      </form>
    </Modal>
  );
}

export function MaintenanceForm({
  onSave,
  onClose,
}: {
  onSave: (record: MaintenanceRecord) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [nextDate, setNextDate] = useState("");
  const [cost, setCost] = useState("");
  const [note, setNote] = useState("");
  return (
    <Modal
      title={t("maintenanceRecord")}
      eyebrow={t("productHistory")}
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            id: crypto.randomUUID(),
            title: title.trim(),
            date,
            nextDate: nextDate || undefined,
            cost: cost ? Number(cost) : undefined,
            note: note || undefined,
          });
        }}
        className="space-y-4"
      >
        <Field label={t("operation")}>
          <input
            required
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t("operationPlaceholder")}
            className="input"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("operationDate")}>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="input"
            />
          </Field>
          <Field label={t("nextMaintenance")}>
            <input
              type="date"
              value={nextDate}
              onChange={(e) => setNextDate(e.target.value)}
              className="input"
            />
          </Field>
        </div>
        <Field label={t("cost")}>
          <input
            inputMode="decimal"
            type="number"
            min="0"
            step="0.01"
            value={cost}
            onChange={(e) => setCost(e.target.value)}
            className="input"
          />
        </Field>
        <Field label={t("note")}>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="input resize-none"
            rows={3}
          />
        </Field>
        <SaveButton />
      </form>
    </Modal>
  );
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-slate-200 p-4 text-sm font-bold">
      <span>{label}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-5 w-5 accent-indigo-600"
      />
    </label>
  );
}
function SaveButton() {
  const { t } = useI18n();
  return (
    <button className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-5 py-4 text-sm font-bold text-white">
      <Save size={18} /> {t("save")}
    </button>
  );
}

export function ConfirmDelete({
  name,
  onConfirm,
  onClose,
}: {
  name: string;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  return (
    <Modal
      title={t("deleteTitle")}
      eyebrow={t("irreversible")}
      onClose={onClose}
    >
      <p className="text-sm leading-6 text-slate-500">
        {t("deleteInfo", { name })}
      </p>
      <div className="mt-6 flex gap-3">
        <button
          onClick={onClose}
          className="min-h-12 flex-1 rounded-2xl bg-slate-100 px-4 py-3.5 text-sm font-bold"
        >
          {t("cancel")}
        </button>
        <button
          onClick={onConfirm}
          className="flex min-h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-rose-600 px-4 py-3.5 text-sm font-bold text-white"
        >
          <Trash2 size={17} /> {t("delete")}
        </button>
      </div>
    </Modal>
  );
}
