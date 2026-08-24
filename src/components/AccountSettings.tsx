import { useEffect, useState } from "react";
import { KeyRound, LoaderCircle, LogOut, Save, ShieldAlert, UserRound } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useI18n } from "../lib/i18n";

const copy = {
  tr: { title: "Hesabınız", profile: "Profil bilgileri", name: "Ad soyad", email: "E-posta", save: "Profili kaydet", saved: "Profiliniz güncellendi.", password: "Şifre yenileme bağlantısı", passwordInfo: "Güvenli şifre yenileme bağlantısını e-posta adresinize gönderin.", send: "Bağlantıyı gönder", sent: "Şifre yenileme bağlantısı istendi. Gelen kutusu ve spam klasörünü kontrol edin.", signOut: "Çıkış yap", danger: "Hesabı sil", dangerInfo: "Tüm evleriniz, ürünleriniz, belgeleriniz, ödeme kayıtlarınız ve hesabınız kalıcı olarak silinir.", confirm: "Onaylamak için SİL yazın", delete: "Hesabımı kalıcı olarak sil", wrong: "Devam etmek için SİL yazmalısınız.", error: "İşlem tamamlanamadı. Lütfen tekrar deneyin.", legal: "Gizlilik ve koşullar" },
  en: { title: "Your account", profile: "Profile details", name: "Full name", email: "Email", save: "Save profile", saved: "Your profile was updated.", password: "Password reset link", passwordInfo: "Send a secure password reset link to your email address.", send: "Send link", sent: "A password reset link was requested. Check your inbox and spam folder.", signOut: "Sign out", danger: "Delete account", dangerInfo: "All homes, products, documents, payment records and your account will be permanently deleted.", confirm: "Type DELETE to confirm", delete: "Permanently delete my account", wrong: "Type DELETE to continue.", error: "We could not complete the action. Please try again.", legal: "Privacy and terms" },
  es: { title: "Tu cuenta", profile: "Datos del perfil", name: "Nombre completo", email: "Correo", save: "Guardar perfil", saved: "Tu perfil se ha actualizado.", password: "Enlace para restablecer contraseña", passwordInfo: "Envía un enlace seguro para restablecer la contraseña a tu correo.", send: "Enviar enlace", sent: "Se ha solicitado el enlace. Revisa la bandeja de entrada y spam.", signOut: "Cerrar sesión", danger: "Eliminar cuenta", dangerInfo: "Todos tus hogares, productos, documentos, pagos y tu cuenta se eliminarán para siempre.", confirm: "Escribe ELIMINAR para confirmar", delete: "Eliminar mi cuenta para siempre", wrong: "Escribe ELIMINAR para continuar.", error: "No pudimos completar la acción. Inténtalo de nuevo.", legal: "Privacidad y condiciones" },
} as const;

export default function AccountSettings({ userId, email, onSignOut }: { userId: string; email?: string; onSignOut: () => void }) {
  const { lang } = useI18n();
  const text = copy[lang];
  const [fullName, setFullName] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const deleteWord = lang === "tr" ? "SİL" : lang === "es" ? "ELIMINAR" : "DELETE";

  useEffect(() => {
    if (!supabase) return;
    void supabase.from("profiles").select("full_name").eq("user_id", userId).maybeSingle().then(({ data }) => {
      if (data?.full_name) setFullName(String(data.full_name));
    });
  }, [userId]);

  const run = async (action: () => Promise<{ error: unknown }>, success: string) => {
    setBusy(true); setError(""); setMessage("");
    const result = await action().catch(() => ({ error: true }));
    setBusy(false);
    if (result.error) setError(text.error); else setMessage(success);
  };

  const deleteAccount = async () => {
    if (!supabase) return;
    if (confirmation.trim() !== deleteWord) { setError(text.wrong); return; }
    setBusy(true); setError("");
    const { error: invokeError } = await supabase.functions.invoke("delete-account", { body: { confirmation: "delete-my-account" } });
    if (invokeError) { setBusy(false); setError(text.error); return; }
    await supabase.auth.signOut({ scope: "global" });
  };

  return (
    <section className="mt-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-2">
      <h2 className="flex items-center gap-3 text-xl font-extrabold"><UserRound className="text-indigo-600" />{text.title}</h2>
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 p-4 sm:p-5">
          <h3 className="font-extrabold">{text.profile}</h3>
          <label className="mt-4 block text-xs font-bold text-slate-500"><span className="mb-2 block">{text.name}</span><input className="input" maxLength={100} value={fullName} onChange={(event) => setFullName(event.target.value)} /></label>
          <label className="mt-3 block text-xs font-bold text-slate-500"><span className="mb-2 block">{text.email}</span><input className="input bg-slate-100 text-slate-400" value={email ?? ""} readOnly /></label>
          <button disabled={busy || fullName.trim().length < 2} onClick={() => void run(async () => { const result = await supabase!.from("profiles").update({ full_name: fullName.trim(), preferred_language: lang }).eq("user_id", userId); return { error: result.error }; }, text.saved)} className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-slate-950 px-4 text-sm font-bold text-white disabled:opacity-50"><Save size={16} />{text.save}</button>
        </div>
        <div className="rounded-2xl bg-slate-50 p-4 sm:p-5">
          <h3 className="flex items-center gap-2 font-extrabold"><KeyRound size={17} />{text.password}</h3>
          <p className="mt-2 text-sm leading-6 text-slate-500">{text.passwordInfo}</p>
          <button disabled={busy || !email} onClick={() => void run(async () => { const result = await supabase!.auth.resetPasswordForEmail(email!, { redirectTo: `${window.location.origin}/` }); return { error: result.error }; }, text.sent)} className="mt-4 flex min-h-12 w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold disabled:opacity-50">{text.send}</button>
          <button onClick={onSignOut} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold"><LogOut size={16} />{text.signOut}</button>
          <div className="mt-4 flex justify-center gap-4 text-xs font-bold text-indigo-700"><a href="/privacy.html" target="_blank" rel="noreferrer">{text.legal}</a></div>
        </div>
      </div>
      {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{message}</p>}
      {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</p>}
      <details className="mt-5 rounded-2xl border border-rose-100 bg-rose-50/50 p-4 sm:p-5">
        <summary className="cursor-pointer list-none font-extrabold text-rose-700"><span className="flex items-center gap-2"><ShieldAlert size={18} />{text.danger}</span></summary>
        <p className="mt-3 text-sm leading-6 text-slate-600">{text.dangerInfo}</p>
        <label className="mt-4 block text-xs font-bold text-slate-500"><span className="mb-2 block">{text.confirm}</span><input className="input border-rose-200" autoComplete="off" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>
        <button disabled={busy} onClick={() => void deleteAccount()} className="mt-3 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-rose-600 px-4 text-sm font-bold text-white disabled:opacity-50">{busy ? <LoaderCircle className="animate-spin" size={17} /> : <ShieldAlert size={17} />}{text.delete}</button>
      </details>
    </section>
  );
}
