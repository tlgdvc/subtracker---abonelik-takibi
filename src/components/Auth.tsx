import React, { useState, useMemo, useEffect } from 'react';
import { motion } from 'motion/react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { LogIn, UserPlus, Mail, Lock, ShieldCheck, Zap, User, X, Cloud, CloudOff, Eye, EyeOff } from 'lucide-react';

interface AuthProps {
  isModal?: boolean;
  onClose?: () => void;
  onLocalLogin?: (user: LocalUser) => void;
}

export interface LocalUser {
  id: string;
  email: string;
  name: string;
  created_at: string;
}

const Auth: React.FC<AuthProps> = ({ isModal = false, onClose, onLocalLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Language Detection
  const [lang, setLang] = useState<'tr' | 'en' | 'es'>('tr');

  useEffect(() => {
    const browserLang = navigator.language.split('-')[0];
    if (browserLang === 'es') setLang('es');
    else if (browserLang === 'en') setLang('en');
    else setLang('tr');
  }, []);

  const t = useMemo(() => ({
    tr: {
      tagline: 'Aboneliklerini Tek Yerden Yönet',
      loginTitle: 'Giriş Yap',
      registerTitle: 'Kayıt Ol',
      emailLabel: 'E-posta',
      passwordLabel: 'Şifre',
      nameLabel: 'Ad Soyad',
      loginBtn: 'Giriş Yap',
      registerBtn: 'Kayıt Ol',
      googleBtn: 'Google ile Devam Et',
      switchToRegister: 'Hesabın yok mu? Kayıt ol',
      switchToLogin: 'Zaten hesabın var mı? Giriş yap',
      secureNote: 'Güvenli altyapı ile verilerin korunur',
      secureFooter: 'Güvenli Altyapı',
      googleError: 'Google ile giriş yapılırken bir hata oluştu.',
      emailError: 'E-posta veya şifre hatalı.',
      registerSuccess: 'Kayıt başarılı! Giriş yapabilirsiniz.',
      registerError: 'Kayıt sırasında bir hata oluştu.',
      localMode: 'Yerel Mod',
      cloudMode: 'Bulut Mod',
      localNote: 'Veriler bu cihazda saklanır',
      cloudNote: 'Veriler bulutta senkronize edilir',
      or: 'veya',
      passwordMin: 'En az 6 karakter',
    },
    en: {
      tagline: 'Manage All Your Subscriptions in One Place',
      loginTitle: 'Sign In',
      registerTitle: 'Sign Up',
      emailLabel: 'Email',
      passwordLabel: 'Password',
      nameLabel: 'Full Name',
      loginBtn: 'Sign In',
      registerBtn: 'Sign Up',
      googleBtn: 'Continue with Google',
      switchToRegister: "Don't have an account? Sign up",
      switchToLogin: 'Already have an account? Sign in',
      secureNote: 'Your data is protected with secure infrastructure',
      secureFooter: 'Secure Infrastructure',
      googleError: 'An error occurred while signing in with Google.',
      emailError: 'Invalid email or password.',
      registerSuccess: 'Registration successful! You can now sign in.',
      registerError: 'An error occurred during registration.',
      localMode: 'Local Mode',
      cloudMode: 'Cloud Mode',
      localNote: 'Data is stored on this device',
      cloudNote: 'Data syncs to the cloud',
      or: 'or',
      passwordMin: 'Minimum 6 characters',
    },
    es: {
      tagline: 'Gestiona Todas Tus Suscripciones en Un Solo Lugar',
      loginTitle: 'Iniciar Sesión',
      registerTitle: 'Registrarse',
      emailLabel: 'Correo electrónico',
      passwordLabel: 'Contraseña',
      nameLabel: 'Nombre Completo',
      loginBtn: 'Iniciar Sesión',
      registerBtn: 'Registrarse',
      googleBtn: 'Continuar con Google',
      switchToRegister: '¿No tienes cuenta? Regístrate',
      switchToLogin: '¿Ya tienes cuenta? Inicia sesión',
      secureNote: 'Tus datos están protegidos con infraestructura segura',
      secureFooter: 'Infraestructura Segura',
      googleError: 'Ocurrió un error al iniciar sesión con Google.',
      emailError: 'Correo electrónico o contraseña inválidos.',
      registerSuccess: '¡Registro exitoso! Ahora puedes iniciar sesión.',
      registerError: 'Ocurrió un error durante el registro.',
      localMode: 'Modo Local',
      cloudMode: 'Modo Nube',
      localNote: 'Los datos se guardan en este dispositivo',
      cloudNote: 'Los datos se sincronizan con la nube',
      or: 'o',
      passwordMin: 'Mínimo 6 caracteres',
    }
  }[lang]), [lang]);

  // Hash password for local auth (simple but functional)
  const hashPassword = async (pwd: string): Promise<string> => {
    const encoder = new TextEncoder();
    const data = encoder.encode(pwd + 'subly_salt_2024');
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    // If Supabase is configured, use Supabase auth
    if (isSupabaseConfigured) {
      try {
        if (isLogin) {
          const { error } = await supabase.auth.signInWithPassword({ email, password });
          if (error) throw error;
          onClose?.();
        } else {
          const { error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } }
          });
          if (error) throw error;
          setSuccess(t.registerSuccess);
          setIsLogin(true);
        }
      } catch (err: any) {
        setError(err.message || (isLogin ? t.emailError : t.registerError));
      } finally {
        setLoading(false);
      }
      return;
    }

    // LOCAL AUTH FALLBACK
    try {
      const users: Record<string, { id: string; email: string; name: string; passwordHash: string; created_at: string }> = 
        JSON.parse(localStorage.getItem('subly_users') || '{}');
      const pwdHash = await hashPassword(password);

      if (isLogin) {
        const user = Object.values(users).find(u => u.email === email && u.passwordHash === pwdHash);
        if (!user) {
          setError(t.emailError);
          setLoading(false);
          return;
        }
        const localUser: LocalUser = { id: user.id, email: user.email, name: user.name, created_at: user.created_at };
        localStorage.setItem('subly_current_user', JSON.stringify(localUser));
        onLocalLogin?.(localUser);
        onClose?.();
      } else {
        if (Object.values(users).find(u => u.email === email)) {
          setError(lang === 'tr' ? 'Bu e-posta zaten kayıtlı.' : lang === 'es' ? 'Este correo ya está registrado.' : 'This email is already registered.');
          setLoading(false);
          return;
        }
        const id = crypto.randomUUID();
        users[id] = { id, email, name: fullName || email.split('@')[0], passwordHash: pwdHash, created_at: new Date().toISOString() };
        localStorage.setItem('subly_users', JSON.stringify(users));
        setSuccess(t.registerSuccess);
        setIsLogin(true);
      }
    } catch (err: any) {
      setError(err.message || t.registerError);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    if (!isSupabaseConfigured) {
      setError(lang === 'tr' ? 'Google ile giriş için Supabase yapılandırması gerekli.' : lang === 'es' ? 'Se requiere configuración de Supabase para iniciar sesión con Google.' : 'Supabase configuration required for Google login.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: window.location.origin }
      });
      if (error) throw error;
    } catch (err: any) {
      setError(err.message || t.googleError);
    } finally {
      setLoading(false);
    }
  };

  const content = (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`max-w-md w-full relative z-10 ${isModal ? 'p-0' : 'p-4'}`}
    >
      <div className="flex items-center justify-end px-6 mb-4">
        {isModal && onClose && (
          <button 
            onClick={onClose}
            className="w-10 h-10 bg-white/10 hover:bg-rose-500/20 text-white rounded-full flex items-center justify-center transition-all border border-white/20"
          >
            <X size={20} />
          </button>
        )}
      </div>

      <div className="bg-white rounded-[3rem] shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 to-violet-500" />
        
        <div className="text-center p-8 pb-4">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl mx-auto flex items-center justify-center mb-4 shadow-xl shadow-indigo-100">
            <Zap className="text-white fill-white" size={28} />
          </div>
          <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none mb-1">Subly</h1>
          <p className="text-slate-400 font-bold tracking-widest text-[9px] uppercase">
            {t.tagline}
          </p>

          {/* Mode indicator */}
          <div className={`mt-4 inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest ${
            isSupabaseConfigured 
              ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' 
              : 'bg-amber-50 text-amber-600 border border-amber-100'
          }`}>
            {isSupabaseConfigured ? <Cloud size={12} /> : <CloudOff size={12} />}
            {isSupabaseConfigured ? t.cloudMode : t.localMode}
          </div>
        </div>

        <div className={isModal ? 'p-8 pt-2' : 'p-10 pt-2'}>
          {/* Tab Switch */}
          <div className="flex bg-slate-50 p-1 rounded-2xl mb-6 border border-slate-100">
            <button
              type="button"
              onClick={() => { setIsLogin(true); setError(null); setSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                isLogin ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <LogIn size={14} /> {t.loginTitle}
            </button>
            <button
              type="button"
              onClick={() => { setIsLogin(false); setError(null); setSuccess(null); }}
              className={`flex-1 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${
                !isLogin ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              <UserPlus size={14} /> {t.registerTitle}
            </button>
          </div>

          {error && (
            <div className="mb-4 p-4 rounded-2xl text-[11px] font-bold border border-rose-100 bg-rose-50 text-rose-500 leading-relaxed">
              {error}
            </div>
          )}

          {success && (
            <div className="mb-4 p-4 rounded-2xl text-[11px] font-bold border border-emerald-100 bg-emerald-50 text-emerald-600 leading-relaxed">
              {success}
            </div>
          )}

          <form onSubmit={handleEmailAuth} className="space-y-4">
            {!isLogin && (
              <div className="relative">
                <User size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type="text"
                  placeholder={t.nameLabel}
                  className="w-full p-4 pl-12 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold text-sm"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </div>
            )}

            <div className="relative">
              <Mail size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
              <input
                type="email"
                placeholder={t.emailLabel}
                className="w-full p-4 pl-12 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <div className="relative">
                <Lock size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  placeholder={t.passwordLabel}
                  className="w-full p-4 pl-12 pr-12 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold text-sm"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={6}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-300 hover:text-slate-500 transition-colors"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {!isLogin && (
                <p className="text-[9px] font-bold text-slate-300 mt-1.5 ml-2 uppercase tracking-wider">{t.passwordMin}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-slate-900 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-[0.15em] hover:bg-indigo-600 transition-all shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  {isLogin ? <LogIn size={16} /> : <UserPlus size={16} />}
                  {isLogin ? t.loginBtn : t.registerBtn}
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          {isSupabaseConfigured && (
            <>
              <div className="flex items-center gap-4 my-5">
                <div className="flex-1 h-px bg-slate-100" />
                <span className="text-[9px] font-bold text-slate-300 uppercase tracking-widest">{t.or}</span>
                <div className="flex-1 h-px bg-slate-100" />
              </div>

              <button 
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full bg-white border-2 border-slate-100 text-slate-800 p-4 rounded-2xl font-bold text-sm tracking-tight hover:bg-slate-50 transition-all flex items-center justify-center gap-3 shadow-sm disabled:opacity-50"
              >
                <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5" />
                {t.googleBtn}
              </button>
            </>
          )}

          {/* Switch mode */}
          <button
            type="button"
            onClick={() => { setIsLogin(!isLogin); setError(null); setSuccess(null); }}
            className="w-full mt-4 text-[10px] font-bold text-indigo-500 hover:text-indigo-700 transition-colors text-center"
          >
            {isLogin ? t.switchToRegister : t.switchToLogin}
          </button>

          <p className="text-[9px] text-slate-300 text-center font-bold uppercase tracking-widest mt-4">
            {isSupabaseConfigured ? t.cloudNote : t.localNote}
          </p>
        </div>
      </div>
    </motion.div>
  );

  if (isModal) return content;

  return (
    <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6 font-sans relative overflow-hidden">
      <div className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none">
        <div className="absolute -top-1/2 -left-1/4 w-full h-full bg-indigo-500 rounded-full blur-[150px]" />
        <div className="absolute -bottom-1/2 -right-1/4 w-full h-full bg-violet-600 rounded-full blur-[150px]" />
      </div>
      {content}
      <div className="absolute bottom-10 left-0 w-full flex items-center justify-center gap-4 text-white/40 text-[10px] uppercase tracking-[0.2em] font-bold">
        <div className="h-[1px] w-8 bg-white/10" />
        <ShieldCheck size={14} />
        {t.secureFooter}
        <div className="h-[1px] w-8 bg-white/10" />
      </div>
    </div>
  );
};

export default Auth;
