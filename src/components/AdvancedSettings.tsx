import { useEffect, useRef, useState } from "react";
import {
  BellRing,
  Download,
  FileText,
  FileUp,
  Home,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { domainLabel, useI18n } from "../lib/i18n";
import type { useHomeMemory } from "../lib/useHomeMemory";
import {
  getNotificationStatus,
  requestNotificationPermission,
  type BrowserNotificationStatus,
} from "../lib/notifications";

type Memory = ReturnType<typeof useHomeMemory>;
const text = {
  tr: [
    "Hatırlatma tercihleri",
    "Yaklaşan uyarıları göster",
    "Ödeme",
    "Garanti",
    "Bakım",
    "Evleri yönet",
    "Ev adını değiştir",
    "Kayıtların taşınacağı ev",
    "Evi sil ve kayıtları taşı",
    "JSON yedeği içe aktar",
    "İçe aktarma mevcut yerel verilerin yerine geçer.",
    "Yedek başarıyla geri yüklendi.",
    "Geçerli bir Subly yedeği değil.",
    "gün",
    "Veri yönetimi",
    "Tam yedeğinizi saklayın, envanterinizi dışa aktarın veya daha önce aldığınız bir yedeği geri yükleyin.",
    "JSON yedeği indir",
    "CSV envanteri indir",
    "Demo verisini geri yükle",
    "Bu işlem yerel değişikliklerinizi siler ve örnek kayıtları yeniden oluşturur.",
    "Demo verisini sıfırla",
    "Tüm yerel değişiklikler silinsin mi?",
    "Bu evi silip tüm kayıtlarını seçilen eve taşımak istiyor musunuz?",
    "Ev adını kaydet",
    "Tarayıcı bildirimlerini aç",
    "Bildirim izni verildi.",
    "Bildirimler bu tarayıcıda desteklenmiyor veya izin verilmedi.",
    "PDF envanteri indir",
    "Bu tarayıcı sistem bildirimi sunmuyor. Subly içindeki zil ve yaklaşanlar listesi çalışmaya devam eder.",
    "Bildirim izni tarayıcı ayarlarından engellenmiş. Site izinlerinden bildirimleri açabilirsiniz.",
    "İzin bekleniyor. Düğmeye dokunduğunuzda tarayıcı sizden onay ister.",
    "Sistem bildirimleri açık",
  ],
  en: [
    "Reminder preferences",
    "Show upcoming alerts",
    "Payment",
    "Warranty",
    "Maintenance",
    "Manage homes",
    "Rename home",
    "Destination home",
    "Delete home and move records",
    "Import JSON backup",
    "Importing replaces current local data.",
    "Backup restored successfully.",
    "Not a valid Subly backup.",
    "days",
    "Data management",
    "Keep a full backup, export your inventory or restore a backup you created earlier.",
    "Download JSON backup",
    "Download CSV inventory",
    "Restore demo data",
    "This deletes your local changes and recreates the sample records.",
    "Reset demo data",
    "Delete all local changes?",
    "Delete this home and move all its records to the selected home?",
    "Save home name",
    "Enable browser notifications",
    "Notification permission granted.",
    "Notifications are unsupported or permission was denied.",
    "Download PDF inventory",
    "This browser does not provide system notifications. The Subly bell and upcoming list will continue to work.",
    "Notifications are blocked in browser settings. You can enable them in the site's permissions.",
    "Permission is pending. Your browser will ask when you select the button.",
    "System notifications are on",
  ],
  es: [
    "Preferencias de avisos",
    "Mostrar alertas próximas",
    "Pago",
    "Garantía",
    "Mantenimiento",
    "Gestionar hogares",
    "Cambiar nombre",
    "Hogar de destino",
    "Eliminar hogar y mover registros",
    "Importar copia JSON",
    "La importación reemplaza los datos locales.",
    "Copia restaurada correctamente.",
    "No es una copia válida de Subly.",
    "días",
    "Gestión de datos",
    "Guarda una copia completa, exporta tu inventario o restaura una copia anterior.",
    "Descargar copia JSON",
    "Descargar inventario CSV",
    "Restaurar datos de demostración",
    "Esta acción elimina los cambios locales y recrea los registros de ejemplo.",
    "Restablecer demo",
    "¿Eliminar todos los cambios locales?",
    "¿Eliminar este hogar y trasladar todos sus registros al hogar seleccionado?",
    "Guardar nombre del hogar",
    "Activar notificaciones del navegador",
    "Permiso de notificaciones concedido.",
    "Las notificaciones no son compatibles o se denegó el permiso.",
    "Descargar inventario PDF",
    "Este navegador no ofrece notificaciones del sistema. La campana y la lista de próximos eventos de Subly seguirán funcionando.",
    "Las notificaciones están bloqueadas en el navegador. Puedes activarlas en los permisos del sitio.",
    "El permiso está pendiente. El navegador te preguntará al pulsar el botón.",
    "Notificaciones del sistema activadas",
  ],
} as const;

export default function AdvancedSettings({ memory }: { memory: Memory }) {
  const { lang } = useI18n();
  const copy = text[lang];
  const current = memory.state.households.find(
    (item) => item.id === memory.activeHouseholdId,
  );
  const alternatives = memory.state.households.filter(
    (item) => item.id !== memory.activeHouseholdId,
  );
  const [name, setName] = useState(current?.name ?? "");
  const [target, setTarget] = useState(alternatives[0]?.id ?? "");
  const [message, setMessage] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [notificationStatus, setNotificationStatus] = useState<BrowserNotificationStatus>(
    () => getNotificationStatus(),
  );
  const fileInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    setName(current?.name ?? "");
    setTarget(alternatives[0]?.id ?? "");
  }, [current?.id]);
  const dayFields = [
    ["paymentDaysBefore", copy[2]],
    ["warrantyDaysBefore", copy[3]],
    ["maintenanceDaysBefore", copy[4]],
  ] as const;
  return (
    <section className="mt-5 grid gap-5 lg:grid-cols-2">
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-3 text-xl font-extrabold">
          <BellRing className="text-indigo-600" />
          {copy[0]}
        </h2>
        <label className="mt-5 flex min-h-12 items-center justify-between rounded-2xl bg-slate-50 px-4 text-sm font-bold">
          {copy[1]}
          <input
            type="checkbox"
            checked={memory.state.preferences.enabled}
            onChange={(e) =>
              memory.updatePreferences({ enabled: e.target.checked })
            }
            className="h-5 w-5 accent-indigo-600"
          />
        </label>
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          {dayFields.map(([key, label]) => (
            <label key={key} className="text-xs font-bold text-slate-500">
              <span className="mb-2 block">
                {label} ({copy[13]})
              </span>
              <input
                type="number"
                min="0"
                max="365"
                disabled={!memory.state.preferences.enabled}
                value={memory.state.preferences[key]}
                onChange={(e) =>
                  memory.updatePreferences({
                    [key]: Math.max(0, Math.min(365, Number(e.target.value))),
                  })
                }
                className="input disabled:cursor-not-allowed disabled:opacity-50"
              />
            </label>
          ))}
        </div>
        <button
          type="button"
          disabled={notificationStatus === "unsupported" || notificationStatus === "denied"}
          onClick={async () => {
            const permission = await requestNotificationPermission();
            setNotificationStatus(permission);
            setNotificationMessage(
              permission === "granted"
                ? copy[25]
                : permission === "denied"
                  ? copy[29]
                  : permission === "unsupported"
                    ? copy[28]
                    : copy[30],
            );
          }}
          className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border border-indigo-100 bg-indigo-50 px-4 text-sm font-bold text-indigo-700 transition hover:bg-indigo-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
        >
          <BellRing size={17} />
          {notificationStatus === "granted" ? copy[31] : copy[24]}
        </button>
        <p role="status" className="mt-3 rounded-xl bg-slate-50 px-3 py-2 text-xs font-semibold leading-5 text-slate-500">
          {notificationMessage ||
            (notificationStatus === "granted"
              ? copy[25]
              : notificationStatus === "denied"
                ? copy[29]
                : notificationStatus === "unsupported"
                  ? copy[28]
                  : copy[30])}
        </p>
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-3 text-xl font-extrabold">
          <Home className="text-indigo-600" />
          {copy[5]}
        </h2>
        <label className="mt-5 block text-xs font-bold text-slate-500">
          <span className="mb-2 block">{copy[6]}</span>
          <span className="flex gap-2">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input"
            />
            <button
              onClick={() =>
                current &&
                name.trim() &&
                memory.updateHousehold(current.id, name)
              }
              className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-slate-950 text-white"
              aria-label={copy[23]}
            >
              <Save size={17} />
            </button>
          </span>
        </label>
        {alternatives.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <label className="block text-xs font-bold text-slate-500">
              <span className="mb-2 block">{copy[7]}</span>
              <select
                value={target}
                onChange={(e) => setTarget(e.target.value)}
                className="input"
              >
                {alternatives.map((item) => (
                  <option key={item.id} value={item.id}>
                    {domainLabel(item.name, lang)}
                  </option>
                ))}
              </select>
            </label>
            <button
              onClick={() => {
                if (
                  current &&
                  target &&
                  window.confirm(copy[22])
                ) {
                  memory.removeHousehold(current.id, target);
                }
              }}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-rose-50 px-4 text-sm font-bold text-rose-600"
            >
              <Trash2 size={17} />
              {copy[8]}
            </button>
          </div>
        )}
      </div>
      <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
        <h2 className="text-xl font-extrabold">{copy[14]}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
          {memory.cloudMode
            ? lang === "tr" ? "Bulut verilerinizin kopyasını istediğiniz zaman indirebilirsiniz." : lang === "es" ? "Puedes descargar una copia de tus datos en la nube cuando quieras." : "You can download a copy of your cloud data at any time."
            : copy[15]}
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <button
            onClick={memory.exportJson}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl bg-slate-950 px-4 text-sm font-bold text-white"
          >
            <Download size={17} />
            {copy[16]}
          </button>
          <button
            onClick={memory.exportCsv}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-bold"
          >
            <FileText size={17} />
            {copy[17]}
          </button>
          {!memory.cloudMode && (
            <button
              onClick={() => fileInput.current?.click()}
              className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-bold"
            >
              <FileUp size={17} />
              {copy[9]}
            </button>
          )}
          <button
            onClick={() => void memory.exportPdf()}
            className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-slate-200 px-4 text-sm font-bold"
          >
            <FileText size={17} />
            {copy[27]}
          </button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const result = await memory.importJson(file);
            setMessage(result.ok ? copy[11] : copy[12]);
            e.target.value = "";
          }}
        />
        {message && (
          <p className="mt-3 text-sm font-bold text-slate-600" role="status">
            {message}
          </p>
        )}
        {!memory.cloudMode && <div className="mt-6 border-t border-rose-100 pt-5">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h3 className="font-extrabold text-rose-700">{copy[18]}</h3>
              <p className="mt-1 max-w-xl text-sm leading-6 text-slate-500">
                {copy[19]}
              </p>
            </div>
            <button
              onClick={() =>
                window.confirm(copy[21]) && memory.resetDemo()
              }
              className="flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-rose-50 px-5 text-sm font-bold text-rose-700"
            >
              <RotateCcw size={17} />
              {copy[20]}
            </button>
          </div>
        </div>}
      </div>
    </section>
  );
}
