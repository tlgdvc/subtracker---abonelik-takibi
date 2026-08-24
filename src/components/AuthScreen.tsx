import { useEffect, useState } from "react";
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FileCheck2,
  KeyRound,
  LoaderCircle,
  Mail,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { useI18n } from "../lib/i18n";
import BrandMark from "./BrandMark";

type Mode = "signin" | "signup" | "reset" | "update";

const copy = {
  tr: {
    eyebrow: "EVİNİZİN DİJİTAL HAFIZASI",
    storyTitle: "Evinizdeki her şeyi, yıllar sonra bile hatırlayın.",
    storyBody: "Ürünler, garantiler, faturalar ve abonelikler; aileniz için düzenli, güvenli ve yaşayan bir hafızada.",
    benefits: ["Garanti ve bakım tarihlerini kaçırmayın", "Belgelerinizi özel alanda saklayın", "Tüm ev giderlerinizi tek yerde görün"],
    trustTitle: "Gizliliğiniz temelimizdir",
    trustBody: "Verileriniz yalnızca hesabınıza özel erişim kurallarıyla korunur.",
    title: "Subly’ye hoş geldiniz",
    subtitle: "Dijital ev hafızanıza güvenli biçimde devam edin.",
    signin: "Giriş yap",
    signup: "Hesap oluştur",
    reset: "Şifremi unuttum",
    fullName: "Adınız ve soyadınız",
    fullNamePlaceholder: "Ad Soyad",
    email: "E-posta adresi",
    emailPlaceholder: "ornek@eposta.com",
    password: "Şifre",
    passwordHint: "En az 8 karakter",
    continueEmail: "E-posta ile devam et",
    or: "veya",
    google: "Google ile devam et",
    sendReset: "Sıfırlama bağlantısı gönder",
    sentTitle: "E-postanızı kontrol edin",
    sentBody: "Doğrulama bağlantısını {email} adresine göndermeyi denedik. Gelen kutusu ve spam klasörünü kontrol edin.",
    sentSecurity: "Güvenlik nedeniyle kayıtlı bir hesap olup olmadığını açıklamıyoruz.",
    resetSentBody: "Şifre yenileme bağlantısını {email} adresine göndermeyi denedik. Gelen kutusu ve spam klasörünü kontrol edin.",
    resetSentSecurity: "Bağlantı gelmezse adresi kontrol edip birkaç dakika sonra tekrar deneyin.",
    resend: "E-postayı tekrar gönder",
    resendWait: "{count} sn sonra tekrar gönder",
    resent: "Yeni doğrulama e-postası istendi.",
    back: "Giriş ekranına dön",
    genericError: "İşlem tamamlanamadı. Bilgilerinizi kontrol edip tekrar deneyin.",
    invalidCredentials: "E-posta veya şifre hatalı. Şifrenizi unuttuysanız sıfırlayabilirsiniz.",
    googleError: "Google girişi başlatılamadı. Google sağlayıcı ayarlarını kontrol edin.",
    newPassword: "Yeni şifre",
    confirmPassword: "Yeni şifreyi tekrar yazın",
    updatePassword: "Şifreyi güncelle",
    passwordMismatch: "Şifreler birbiriyle eşleşmiyor.",
    updated: "Şifreniz güvenle güncellendi.",
    recoveryTitle: "Yeni şifrenizi belirleyin",
    recoverySubtitle: "Hesabınız için en az 8 karakterli yeni bir şifre oluşturun.",
    resetTitle: "Şifrenizi yenileyin",
    resetSubtitle: "Hesabınıza ait e-posta adresine güvenli bir bağlantı göndereceğiz.",
    terms: "Devam ederek Subly’nin gizlilik ve güvenlik yaklaşımını kabul etmiş olursunuz.",
  },
  en: {
    eyebrow: "YOUR DIGITAL HOME MEMORY",
    storyTitle: "Remember everything in your home, even years later.",
    storyBody: "Products, warranties, bills and subscriptions in one organized, secure and living memory for your family.",
    benefits: ["Never miss warranty or maintenance dates", "Keep documents in private storage", "See every household cost in one place"],
    trustTitle: "Privacy is our foundation",
    trustBody: "Your data is protected by access rules dedicated to your account.",
    title: "Welcome to Subly",
    subtitle: "Continue securely to your digital home memory.",
    signin: "Sign in",
    signup: "Create account",
    reset: "Forgot password",
    fullName: "Full name",
    fullNamePlaceholder: "Your name",
    email: "Email address",
    emailPlaceholder: "you@example.com",
    password: "Password",
    passwordHint: "At least 8 characters",
    continueEmail: "Continue with email",
    or: "or",
    google: "Continue with Google",
    sendReset: "Send reset link",
    sentTitle: "Check your email",
    sentBody: "We tried to send a verification link to {email}. Check your inbox and spam folder.",
    sentSecurity: "For security, we do not disclose whether an account already exists.",
    resetSentBody: "We tried to send a password reset link to {email}. Check your inbox and spam folder.",
    resetSentSecurity: "If it does not arrive, check the address and try again in a few minutes.",
    resend: "Resend email",
    resendWait: "Resend in {count}s",
    resent: "A new verification email was requested.",
    back: "Back to sign in",
    genericError: "We could not complete that action. Check your details and try again.",
    invalidCredentials: "The email or password is incorrect. You can reset your password if needed.",
    googleError: "Google sign-in could not start. Check the Google provider settings.",
    newPassword: "New password",
    confirmPassword: "Confirm new password",
    updatePassword: "Update password",
    passwordMismatch: "The passwords do not match.",
    updated: "Your password was updated securely.",
    recoveryTitle: "Set your new password",
    recoverySubtitle: "Create a new password with at least 8 characters for your account.",
    resetTitle: "Reset your password",
    resetSubtitle: "We will send a secure link to the email address linked to your account.",
    terms: "By continuing, you accept Subly’s privacy and security approach.",
  },
  es: {
    eyebrow: "LA MEMORIA DIGITAL DE TU HOGAR",
    storyTitle: "Recuerda todo lo que hay en tu hogar, incluso años después.",
    storyBody: "Productos, garantías, facturas y suscripciones en una memoria familiar organizada, segura y viva.",
    benefits: ["No pierdas garantías ni mantenimientos", "Guarda documentos de forma privada", "Consulta todos los gastos del hogar"],
    trustTitle: "La privacidad es nuestra base",
    trustBody: "Tus datos están protegidos por reglas de acceso exclusivas de tu cuenta.",
    title: "Te damos la bienvenida a Subly",
    subtitle: "Continúa de forma segura a la memoria digital de tu hogar.",
    signin: "Iniciar sesión",
    signup: "Crear cuenta",
    reset: "Olvidé mi contraseña",
    fullName: "Nombre completo",
    fullNamePlaceholder: "Tu nombre",
    email: "Correo electrónico",
    emailPlaceholder: "tu@ejemplo.com",
    password: "Contraseña",
    passwordHint: "Al menos 8 caracteres",
    continueEmail: "Continuar con correo",
    or: "o",
    google: "Continuar con Google",
    sendReset: "Enviar enlace",
    sentTitle: "Revisa tu correo",
    sentBody: "Hemos intentado enviar un enlace a {email}. Revisa la bandeja de entrada y spam.",
    sentSecurity: "Por seguridad, no indicamos si ya existe una cuenta.",
    resetSentBody: "Hemos intentado enviar un enlace para restablecer la contraseña a {email}. Revisa la bandeja de entrada y spam.",
    resetSentSecurity: "Si no llega, comprueba la dirección e inténtalo de nuevo en unos minutos.",
    resend: "Reenviar correo",
    resendWait: "Reenviar en {count}s",
    resent: "Se ha solicitado un nuevo correo de verificación.",
    back: "Volver al inicio",
    genericError: "No pudimos completar la acción. Revisa tus datos e inténtalo de nuevo.",
    invalidCredentials: "El correo o la contraseña no son correctos. Puedes restablecerla si lo necesitas.",
    googleError: "No se pudo iniciar Google. Revisa la configuración del proveedor.",
    newPassword: "Nueva contraseña",
    confirmPassword: "Confirmar nueva contraseña",
    updatePassword: "Actualizar contraseña",
    passwordMismatch: "Las contraseñas no coinciden.",
    updated: "Tu contraseña se ha actualizado de forma segura.",
    recoveryTitle: "Crea tu nueva contraseña",
    recoverySubtitle: "Crea una contraseña nueva de al menos 8 caracteres para tu cuenta.",
    resetTitle: "Restablece tu contraseña",
    resetSubtitle: "Enviaremos un enlace seguro al correo asociado con tu cuenta.",
    terms: "Al continuar, aceptas el enfoque de privacidad y seguridad de Subly.",
  },
} as const;

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5">
      <path fill="#4285F4" d="M21.6 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.38a4.6 4.6 0 0 1-2 3.02v2.54h3.24c1.9-1.75 2.98-4.32 2.98-7.41Z" />
      <path fill="#34A853" d="M12 22c2.7 0 4.97-.9 6.62-2.36l-3.24-2.54c-.9.6-2.05.96-3.38.96-2.6 0-4.8-1.76-5.59-4.12H3.06v2.62A10 10 0 0 0 12 22Z" />
      <path fill="#FBBC05" d="M6.41 13.94A6.03 6.03 0 0 1 6.1 12c0-.67.12-1.32.31-1.94V7.44H3.06A10 10 0 0 0 2 12c0 1.61.38 3.14 1.06 4.56l3.35-2.62Z" />
      <path fill="#EA4335" d="M12 5.94c1.47 0 2.79.51 3.83 1.5l2.87-2.88A9.64 9.64 0 0 0 12 2a10 10 0 0 0-8.94 5.44l3.35 2.62C7.2 7.7 9.4 5.94 12 5.94Z" />
    </svg>
  );
}

export default function AuthScreen({ initialMode = "signin", onPasswordUpdated }: { initialMode?: Mode; onPasswordUpdated?: () => void }) {
  const { lang } = useI18n();
  const text = copy[lang];
  const [mode, setMode] = useState<Mode>(initialMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();
  const [error, setError] = useState<string>();
  const [confirmationPending, setConfirmationPending] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(() => setResendSeconds((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const changeMode = (next: Mode) => {
    setMode(next);
    setError(undefined);
    setMessage(undefined);
    setConfirmationPending(false);
  };

  const startGoogle = async () => {
    if (!supabase || busy) return;
    setBusy(true);
    setError(undefined);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/` },
    });
    if (oauthError) {
      setBusy(false);
      setError(text.googleError);
    }
  };

  const resendConfirmation = async () => {
    if (!supabase || resendSeconds > 0 || !email) return;
    setBusy(true);
    setError(undefined);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email,
      options: { emailRedirectTo: `${window.location.origin}/` },
    });
    setBusy(false);
    if (resendError) {
      setError(text.genericError);
      return;
    }
    setMessage(text.resent);
    setResendSeconds(60);
  };

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!supabase || busy) return;
    setBusy(true);
    setError(undefined);
    setMessage(undefined);
    if (mode === "update" && password !== passwordConfirmation) {
      setBusy(false);
      setError(text.passwordMismatch);
      return;
    }
    const redirectTo = `${window.location.origin}/`;
    const result =
      mode === "update"
        ? await supabase.auth.updateUser({ password })
        : mode === "signup"
          ? await supabase.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: redirectTo, data: { full_name: fullName.trim(), preferred_language: lang } },
            })
          : mode === "reset"
            ? await supabase.auth.resetPasswordForEmail(email, { redirectTo })
            : await supabase.auth.signInWithPassword({ email, password });
    setBusy(false);
    if (result.error) {
      setError(result.error.code === "invalid_credentials" ? text.invalidCredentials : text.genericError);
      return;
    }
    if (mode === "signup") {
      setConfirmationPending(!("session" in result.data) || !result.data.session);
      setResendSeconds(60);
    }
    if (mode === "reset") {
      setConfirmationPending(true);
      setResendSeconds(60);
    }
    if (mode === "update") {
      setMessage(text.updated);
      window.setTimeout(() => onPasswordUpdated?.(), 700);
    }
  };

  const heading = mode === "update" ? text.recoveryTitle : mode === "reset" ? text.resetTitle : text.title;
  const subtitle = mode === "update" ? text.recoverySubtitle : mode === "reset" ? text.resetSubtitle : text.subtitle;

  return (
    <main className="min-h-screen bg-[#f5f6f8] p-3 sm:p-5 lg:grid lg:place-items-center">
      <section className="mx-auto grid min-h-[calc(100vh-1.5rem)] w-full max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-2xl shadow-slate-950/10 sm:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[1.08fr_.92fr]">
        <aside className="relative hidden overflow-hidden bg-slate-950 p-10 text-white lg:flex lg:flex-col lg:justify-between xl:p-14">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-600/30 blur-3xl" />
          <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-violet-500/20 blur-3xl" />
          <div className="relative">
            <div className="flex items-center gap-3">
              <BrandMark className="h-11 w-11" />
              <span className="text-xl font-extrabold tracking-tight">Subly</span>
            </div>
            <p className="mt-16 text-xs font-bold tracking-[.22em] text-indigo-300">{text.eyebrow}</p>
            <h1 className="mt-5 max-w-lg text-4xl font-extrabold leading-[1.08] tracking-[-.045em] xl:text-5xl">{text.storyTitle}</h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-slate-300">{text.storyBody}</p>
            <div className="mt-9 space-y-4">
              {text.benefits.map((benefit) => (
                <div key={benefit} className="flex items-center gap-3 text-sm font-bold text-slate-100">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-emerald-400/15 text-emerald-300"><Check size={15} strokeWidth={3} /></span>
                  {benefit}
                </div>
              ))}
            </div>
          </div>
          <div className="relative flex items-start gap-4 rounded-3xl border border-white/10 bg-white/[.06] p-5 backdrop-blur">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-400/15 text-indigo-300"><ShieldCheck size={20} /></span>
            <div><p className="font-extrabold">{text.trustTitle}</p><p className="mt-1 text-xs leading-5 text-slate-400">{text.trustBody}</p></div>
          </div>
        </aside>

        <div className="flex items-center justify-center px-5 py-8 sm:px-10 lg:px-12 xl:px-16">
          <div className="w-full max-w-md">
            <div className="flex items-center gap-3 lg:hidden">
              <BrandMark />
              <div><p className="font-extrabold">Subly</p><p className="text-[10px] font-bold tracking-widest text-indigo-600">{text.eyebrow}</p></div>
            </div>

            {confirmationPending ? (
              <div className="py-8 text-center">
                <span className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-emerald-50 text-emerald-600"><Mail size={28} /></span>
                <h2 className="mt-6 text-3xl font-extrabold tracking-[-.035em]">{text.sentTitle}</h2>
                <p className="mt-3 text-sm leading-6 text-slate-500">{(mode === "reset" ? text.resetSentBody : text.sentBody).replace("{email}", email)}</p>
                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-5 text-slate-400">{mode === "reset" ? text.resetSentSecurity : text.sentSecurity}</p>
                {message && <p role="status" className="mt-4 text-sm font-bold text-emerald-700">{message}</p>}
                {error && <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-700">{error}</p>}
                {mode === "signup" && (
                  <button onClick={() => void resendConfirmation()} disabled={busy || resendSeconds > 0} className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 disabled:opacity-50">
                    <RefreshCw size={16} className={busy ? "animate-spin" : ""} />
                    {resendSeconds > 0 ? text.resendWait.replace("{count}", String(resendSeconds)) : text.resend}
                  </button>
                )}
                <button onClick={() => changeMode("signin")} className="mt-4 min-h-11 text-sm font-bold text-indigo-700">{text.back}</button>
              </div>
            ) : (
              <>
                <div className="mt-9 lg:mt-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-600"><Sparkles size={15} /> {text.eyebrow}</div>
                  <h2 className="mt-3 text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">{heading}</h2>
                  <p className="mt-3 text-sm leading-6 text-slate-500">{subtitle}</p>
                </div>

                {(mode === "signin" || mode === "signup") && (
                  <div className="mt-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
                    <button onClick={() => changeMode("signin")} className={`min-h-10 rounded-lg text-sm font-bold transition ${mode === "signin" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}>{text.signin}</button>
                    <button onClick={() => changeMode("signup")} className={`min-h-10 rounded-lg text-sm font-bold transition ${mode === "signup" ? "bg-white text-slate-950 shadow-sm" : "text-slate-500"}`}>{text.signup}</button>
                  </div>
                )}

                {(mode === "signin" || mode === "signup") && (
                  <>
                    <button type="button" onClick={() => void startGoogle()} disabled={busy} className="mt-5 flex min-h-12 w-full items-center justify-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 disabled:opacity-60">
                      <GoogleMark /> {text.google}
                    </button>
                    <div className="my-5 flex items-center gap-3 text-[11px] font-bold uppercase tracking-widest text-slate-300"><span className="h-px flex-1 bg-slate-200" />{text.or}<span className="h-px flex-1 bg-slate-200" /></div>
                  </>
                )}

                <form className="space-y-4" onSubmit={submit}>
                  {mode === "signup" && (
                    <AuthField label={text.fullName} icon={<UserRound size={17} />}>
                      <input className="auth-input" type="text" autoComplete="name" minLength={2} maxLength={100} required value={fullName} onChange={(event) => setFullName(event.target.value)} placeholder={text.fullNamePlaceholder} />
                    </AuthField>
                  )}
                  {mode !== "update" && (
                    <AuthField label={text.email} icon={<Mail size={17} />}>
                      <input className="auth-input" type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder={text.emailPlaceholder} />
                    </AuthField>
                  )}
                  {mode !== "reset" && (
                    <AuthField label={mode === "update" ? text.newPassword : text.password} hint={text.passwordHint} icon={<KeyRound size={17} />} action={
                      <button type="button" onClick={() => setShowPassword((value) => !value)} className="grid h-9 w-9 place-items-center text-slate-400" aria-label={showPassword ? "Hide password" : "Show password"}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button>
                    }>
                      <input className="auth-input pr-11" type={showPassword ? "text" : "password"} minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} required value={password} onChange={(event) => setPassword(event.target.value)} />
                    </AuthField>
                  )}
                  {mode === "update" && (
                    <AuthField label={text.confirmPassword} icon={<KeyRound size={17} />}>
                      <input className="auth-input" type="password" minLength={8} autoComplete="new-password" required value={passwordConfirmation} onChange={(event) => setPasswordConfirmation(event.target.value)} />
                    </AuthField>
                  )}
                  {error && <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-bold leading-5 text-rose-700">{error}</p>}
                  {message && <p role="status" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700">{message}</p>}
                  <button disabled={busy} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/20 transition hover:bg-indigo-700 disabled:opacity-60">
                    {busy ? <LoaderCircle className="animate-spin" size={18} /> : mode === "update" ? <FileCheck2 size={18} /> : <ArrowRight size={18} />}
                    {mode === "update" ? text.updatePassword : mode === "reset" ? text.sendReset : mode === "signup" ? text.signup : text.continueEmail}
                  </button>
                </form>

                <div className="mt-4 flex justify-center text-xs font-bold text-indigo-700">
                  {mode === "signin" ? <button onClick={() => changeMode("reset")}>{text.reset}</button> : mode === "reset" ? <button onClick={() => changeMode("signin")}>{text.back}</button> : null}
                </div>
                <a href="/privacy.html" target="_blank" rel="noreferrer" className="mt-7 flex items-start justify-center gap-2 border-t border-slate-100 pt-5 text-center text-[11px] leading-5 text-slate-400 hover:text-indigo-600"><ShieldCheck className="mt-0.5 shrink-0 text-emerald-600" size={15} /> {text.terms}</a>
              </>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

function AuthField({ label, hint, icon, action, children }: { label: string; hint?: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <label className="block text-sm font-bold text-slate-700">
      <span className="flex items-center justify-between gap-2"><span>{label}</span>{hint && <span className="text-[11px] font-semibold text-slate-400">{hint}</span>}</span>
      <span className="relative mt-2 block">
        <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
        {children}
        {action && <span className="absolute right-1 top-1/2 -translate-y-1/2">{action}</span>}
      </span>
    </label>
  );
}
