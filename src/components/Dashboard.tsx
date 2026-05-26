import React, { useState, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Trash2, 
  CreditCard, 
  Calendar, 
  ChevronRight, 
  TrendingUp,
  TrendingDown,
  Tv,
  Music,
  BookOpen,
  Zap,
  Heart,
  MoreHorizontal,
  Loader2,
  LogOut,
  Trophy,
  ArrowRight,
  ShieldCheck,
  BarChart3,
  Search,
  MessageSquare,
  Lightbulb,
  X,
  Target,
  Users
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { Subscription, Category, CATEGORIES, EXCHANGE_RATES } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import Auth, { LocalUser } from './Auth';
import CalendarWidget from './CalendarWidget';

const Dashboard: React.FC = () => {
  const [session, setSession] = useState<any>(null);
  const [localUser, setLocalUser] = useState<LocalUser | null>(null);
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPro, setIsPro] = useState(true);

  // Determine if any user (Supabase or local) is logged in
  const currentUser = session?.user || localUser;
  const currentUserName = session?.user?.user_metadata?.full_name || session?.user?.email?.split('@')[0] || localUser?.name || null;
  const currentDay = new Date().getDate();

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
      monthlyTotal: 'Aylık Toplam',
      yearlyTotal: 'Yıllık Toplam',
      activeSubs: 'Aktif Abonelik',
      paymentPlan: 'Ödeme Planı',
      newSub: 'Yeni Abonelik Ekle',
      monthSummary: 'Harcama Özeti',
      remainingDays: 'Kalan Gün',
      upcomingPayments: 'Gelecek Ödemeler',
      pendingCount: 'Bekleyen Adet',
      trial: 'DENEME',
      today: 'BUGÜN ÖDENECEK',
      everyMonth: 'HER AYIN {day}. GÜNÜ',
      noSubsTitle: 'Henüz abonelik yok',
      noSubsDesc: 'İlk aboneliğini ekleyerek dijital bütçeni kontrol altına al.',
      addFirst: 'İLKİNİ EKLE',
      assistant: 'Abonelik Asistanı',
      pro: 'Tam Sürüm',
      logout: 'Çıkış Yap',
      signUp: 'Giriş Yap',
      distribution: 'Harcama Dağılımı',
      disclaimer: '* Kur farkları ve vergi güncellemeleri dahil edilmemiştir.',
      loading: 'Yükleniyor...',
      save: 'KAYDET',
      cancel: 'Vazgeç',
      serviceName: 'Servis Adı',
      price: 'Tutar',
      billingDay: 'Yenileme Günü',
      category: 'Kategori',
      trialMode: 'Deneme Modu',
      trialDesc: 'Kartından para çekilmeden uyaralım.',
      urgent: 'YAKLAŞAN ÖDEME'
    },
    en: {
      monthlyTotal: 'Monthly Total',
      yearlyTotal: 'Yearly Total',
      activeSubs: 'Active Subscriptions',
      paymentPlan: 'Payment Plan',
      newSub: 'Add New Subscription',
      monthSummary: 'Spending Summary',
      remainingDays: 'Days Left',
      upcomingPayments: 'Upcoming Payments',
      pendingCount: 'Pending Count',
      trial: 'TRIAL',
      today: 'PAY TODAY',
      everyMonth: 'DAY {day} OF MONTH',
      noSubsTitle: 'No subscriptions yet',
      noSubsDesc: 'Start managing your digital budget by adding your first subscription.',
      addFirst: 'ADD FIRST',
      assistant: 'Subscription Assistant',
      pro: 'Pro Version',
      logout: 'Logout',
      signUp: 'Sign In',
      distribution: 'Spending Distribution',
      disclaimer: '* Currency fluctuations and tax updates not included.',
      loading: 'Loading...',
      save: 'SAVE',
      cancel: 'Cancel',
      serviceName: 'Service Name',
      price: 'Price',
      billingDay: 'Billing Day',
      category: 'Category',
      trialMode: 'Trial Mode',
      trialDesc: 'Get notified before being charged.',
      urgent: 'UPCOMING PAYMENT'
    },
    es: {
      monthlyTotal: 'Total Mensual',
      yearlyTotal: 'Total Anual',
      activeSubs: 'Suscripciones Activas',
      paymentPlan: 'Plan de Pagos',
      newSub: 'Añadir Nueva Suscripción',
      monthSummary: 'Resumen de Gastos',
      remainingDays: 'Días Restantes',
      upcomingPayments: 'Próximos Pagos',
      pendingCount: 'Pendientes',
      trial: 'PRUEBA',
      today: 'PAGAR HOY',
      everyMonth: 'DÍA {day} DEL MES',
      noSubsTitle: 'Aún no hay suscripciones',
      noSubsDesc: 'Empieza a gestionar tu presupuesto digital añadiendo tu primera suscripción.',
      addFirst: 'AÑADIR PRIMERA',
      assistant: 'Asistente de Suscripciones',
      pro: 'Versión Pro',
      logout: 'Cerrar Sesión',
      signUp: 'Iniciar Sesión',
      distribution: 'Distribución de Gastos',
      disclaimer: '* No se incluyen fluctuaciones de divisas ni actualizaciones de impuestos.',
      loading: 'Cargando...',
      save: 'GUARDAR',
      cancel: 'Cancelar',
      serviceName: 'Nombre del Servicio',
      price: 'Precio',
      billingDay: 'Día de Facturación',
      category: 'Categoría',
      trialMode: 'Modo de Prueba',
      trialDesc: 'Te avisamos antes de que te cobren.',
      urgent: 'PAGO PRÓXIMO'
    }
  }[lang]), [lang]);

  const [newSub, setNewSub] = useState({
    name: '',
    price: '',
    day: currentDay.toString(),
    category: 'Eğlence' as Category,
    currency: 'TRY' as 'TRY' | 'USD' | 'EUR',
    is_trial: false,
    trial_end_date: ''
  });

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  const isTrialing = useMemo(() => {
    if (!session?.user?.created_at) return false;
    const createdAt = new Date(session.user.created_at).getTime();
    const now = new Date().getTime();
    const diffDays = (now - createdAt) / (1000 * 60 * 60 * 24);
    return diffDays <= 7;
  }, [session]);

  // Auth Status — Supabase + Local fallback
  useEffect(() => {
    // Check for local user first
    const stored = localStorage.getItem('subly_current_user');
    if (stored) {
      try { setLocalUser(JSON.parse(stored)); } catch { /* ignore */ }
    }

    // Then check Supabase session
    if (isSupabaseConfigured) {
      supabase.auth.getSession().then(({ data: { session } }) => {
        setSession(session);
        if (session) setShowAuthModal(false);
      });

      const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
        setSession(session);
        if (session) setShowAuthModal(false);
      });

      return () => subscription.unsubscribe();
    }
  }, []);

  // Fetch subscriptions (From Supabase if logged in, else LocalStorage)
  useEffect(() => {
    fetchSubscriptions();
  }, [session, localUser]);

  const fetchSubscriptions = async () => {
    setIsLoading(true);
    setErrorMessage(null);

    // Determine storage key — namespaced per user
    const storageKey = localUser ? `subly_subs_${localUser.id}` : 'subly_demo_subs';

    // If NOT using Supabase session, use LocalStorage
    if (!session?.user) {
      const localData = localStorage.getItem(storageKey);
      if (localData) {
        setSubscriptions(JSON.parse(localData));
      } else {
        // Rich sample data for first-time value display
        const sampleData: Subscription[] = [
          { id: 's1', service_name: 'Netflix', price: 199.9, currency: 'TRY', billing_day: 15, category: 'Eğlence' },
          { id: 's2', service_name: 'Spotify', price: 59.9, currency: 'TRY', billing_day: 5, category: 'Yaşam' },
          { id: 's3', service_name: 'ChatGPT Plus', price: 20, currency: 'USD', billing_day: 22, category: 'Teknoloji' },
          { id: 's4', service_name: 'YouTube Premium', price: 79.9, currency: 'TRY', billing_day: 10, category: 'Eğlence' },
          { id: 's5', service_name: 'iCloud+', price: 6.49, currency: 'TRY', billing_day: 1, category: 'Teknoloji' },
        ];
        setSubscriptions(sampleData);
        localStorage.setItem(storageKey, JSON.stringify(sampleData));
      }
      setIsLoading(false);
      return;
    }

    // If LOGGED IN, use Supabase
    try {
      const { data, error } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('user_id', session.user.id)
        .order('billing_day', { ascending: true });

      if (error) throw error;
      
      setSubscriptions(data.map((item: any) => ({
        id: item.id,
        service_name: item.service_name || item.name,
        price: item.price,
        currency: item.currency || 'TRY',
        billing_day: item.billing_day,
        category: item.category || 'Genel',
        is_trial: item.is_trial,
        trial_end_date: item.trial_end_date
      })));
    } catch (error) {
      console.error('Error fetching subscriptions:', error);
      setErrorMessage('Bulut verileri yüklenirken bir hata oluştu.');
    } finally {
      setIsLoading(false);
    }
  };

  const addSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSub.name || !newSub.price) return;

    // Limitler kaldırıldı
    const payload = {
      service_name: newSub.name,
      price: parseFloat(newSub.price),
      currency: newSub.currency,
      billing_day: parseInt(newSub.day) || 1,
      category: newSub.category,
      is_trial: newSub.is_trial,
      trial_end_date: newSub.is_trial ? newSub.trial_end_date : null
    };

    // LOCAL STORAGE PATH (DEMO or local user)
    if (!session?.user) {
      const storageKey = localUser ? `subly_subs_${localUser.id}` : 'subly_demo_subs';
      const added: Subscription = {
        id: crypto.randomUUID?.() || Math.random().toString(36).substring(2, 9),
        ...payload
      };
      const updated = [...subscriptions, added];
      setSubscriptions(updated);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      setNewSub({ name: '', price: '', day: currentDay.toString(), category: 'Eğlence', currency: 'TRY', is_trial: false, trial_end_date: '' });
      setIsFormOpen(false);
      showToast('Abonelik başarıyla kaydedildi.');
      return;
    }

    // SUPABASE PATH (LOGGED IN)
    try {
      const { error } = await supabase
        .from('subscriptions')
        .insert([{ ...payload, user_id: session.user.id }]);

      if (error) throw error;
      fetchSubscriptions();
      setNewSub({ name: '', price: '', day: currentDay.toString(), category: 'Eğlence', currency: 'TRY', is_trial: false, trial_end_date: '' });
      setIsFormOpen(false);
      showToast('Bulut hesabına kaydedildi.');
    } catch (error) {
      console.error('Error:', error);
      showToast('Bir hata oluştu, lütfen tekrar deneyin.', 'error');
    }
  };

  const removeSubscription = async (id: string) => {
    if (!session?.user) {
      const storageKey = localUser ? `subly_subs_${localUser.id}` : 'subly_demo_subs';
      const updated = subscriptions.filter(s => s.id !== id);
      setSubscriptions(updated);
      localStorage.setItem(storageKey, JSON.stringify(updated));
      return;
    }

    try {
      await supabase.from('subscriptions').delete().eq('id', id);
      setSubscriptions(prev => prev.filter(s => s.id !== id));
    } catch (error) {
      console.error('Error:', error);
    }
  };

  const sortedSubscriptions = useMemo(() => {
    return [...subscriptions].sort((a, b) => {
      // Find days until next billing
      const getDaysUntil = (day: number) => {
        if (day >= currentDay) return day - currentDay;
        return (30 - currentDay) + day; // Approximation
      };
      return getDaysUntil(a.billing_day) - getDaysUntil(b.billing_day);
    });
  }, [subscriptions, currentDay]);

  const nearestSub = sortedSubscriptions[0];

  const totalMonthly = useMemo(() => {
    return subscriptions.reduce((acc, sub) => {
      const rate = EXCHANGE_RATES[sub.currency] || 1;
      return acc + (sub.price * rate);
    }, 0);
  }, [subscriptions]);

  const handleLogout = () => {
    if (session?.user) {
      supabase.auth.signOut();
    }
    if (localUser) {
      localStorage.removeItem('subly_current_user');
      setLocalUser(null);
    }
    setSession(null);
  };

  const categorySummary = useMemo(() => {
    const summary: Record<string, number> = {};
    subscriptions.forEach(sub => {
      const rate = EXCHANGE_RATES[sub.currency] || 1;
      summary[sub.category] = (summary[sub.category] || 0) + (sub.price * rate);
    });
    return Object.entries(summary)
      .map(([name, value]) => ({ name, value, percent: (value / totalMonthly) * 100 }))
      .sort((a, b) => b.value - a.value);
  }, [subscriptions, totalMonthly]);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'Eğlence': return <Tv size={18} />;
      case 'Yaşam': return <Music size={18} />;
      case 'Eğitim': return <BookOpen size={18} />;
      case 'Teknoloji': return <Zap size={18} />;
      case 'Sağlık': return <Heart size={18} />;
      case 'İş': return <Trophy size={18} />;
      default: return <MoreHorizontal size={18} />;
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCFB] text-slate-900 font-sans pb-20">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -50, x: '-50%' }}
            animate={{ opacity: 1, y: 20, x: '-50%' }}
            exit={{ opacity: 0, y: -50, x: '-50%' }}
            className={`fixed top-4 left-1/2 z-[200] px-6 py-3 rounded-2xl shadow-2xl font-bold text-xs uppercase tracking-widest flex items-center gap-3 border ${
              toast.type === 'success' 
                ? 'bg-emerald-500 text-white border-emerald-400' 
                : 'bg-rose-500 text-white border-rose-400'
            }`}
          >
            {toast.type === 'success' ? <ShieldCheck size={16} /> : <Zap size={16} />}
            {toast.message}
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showAuthModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md">
            <motion.div 
              initial={{ scale: 0.9, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.9, opacity: 0, y: 20 }}
              className="relative w-full max-w-md mx-auto"
            >
              <Auth 
                isModal={true} 
                onClose={() => setShowAuthModal(false)} 
                onLocalLogin={(user) => {
                  setLocalUser(user);
                  setShowAuthModal(false);
                }}
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Header / Summary Card */}
      <div className="relative overflow-hidden bg-slate-900 pt-10 pb-28 px-6 rounded-b-[3rem] shadow-2xl">
        <div className="absolute top-0 left-0 w-full h-full overflow-hidden opacity-20 pointer-events-none">
          <div className="absolute -top-1/2 -left-1/4 w-full h-full bg-indigo-500 rounded-full blur-[140px]" />
          <div className="absolute -bottom-1/2 -right-1/4 w-full h-full bg-violet-600 rounded-full blur-[140px]" />
        </div>

        <div className="max-w-xl mx-auto relative z-10">
          <div className="flex items-center justify-between mb-10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-white/10 backdrop-blur-xl rounded-2xl flex items-center justify-center border border-white/10">
                <Zap className="text-white fill-white" size={24} />
              </div>
              <div>
                <h2 className="text-lg font-black text-white tracking-tight leading-none">Subly</h2>
                <p className="text-[10px] font-bold text-white/30 uppercase tracking-[0.2em] mt-1">{t.assistant}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              {!currentUser ? (
                <button 
                  onClick={() => setShowAuthModal(true)}
                  className="px-6 py-2.5 bg-indigo-600 shadow-lg shadow-indigo-500/20 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all flex items-center gap-2"
                >
                  {t.signUp} <ArrowRight size={14} />
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <div className="flex flex-col items-end mr-2">
                    <p className="text-[10px] font-black text-white uppercase tracking-wider">
                      {currentUserName}
                    </p>
                    <p className="text-[8px] font-bold text-indigo-400 uppercase tracking-widest">{t.pro}</p>
                  </div>
                  <button 
                    onClick={handleLogout}
                    className="w-10 h-10 bg-white/5 hover:bg-rose-500/20 border border-white/5 text-white/40 hover:text-rose-400 rounded-xl flex items-center justify-center transition-all"
                  >
                    <LogOut size={18} />
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <motion.div 
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[2rem] relative"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{t.monthlyTotal}</p>
                <TrendingUp size={12} className="text-emerald-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xs font-medium text-indigo-400">{lang === 'tr' ? '₺' : lang === 'es' ? '€' : '$'}</span>
                <h3 className="text-2xl font-black text-white tracking-tight leading-none">
                  {totalMonthly.toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { maximumFractionDigits: 0 })}
                </h3>
              </div>
            </motion.div>

            <motion.div 
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              className="bg-white/5 backdrop-blur-xl border border-white/10 p-5 rounded-[2rem]"
            >
              <div className="flex items-center justify-between mb-2">
                <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">{t.yearlyTotal}</p>
                <Zap size={12} className="text-amber-400" />
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-xs font-medium text-emerald-400">{lang === 'tr' ? '₺' : lang === 'es' ? '€' : '$'}</span>
                <h3 className="text-2xl font-black text-white tracking-tight leading-none">
                  {(totalMonthly * 12).toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { maximumFractionDigits: 0 })}
                </h3>
              </div>
            </motion.div>
          </div>
        </div>
      </div>

      <main className="max-w-xl mx-auto -mt-12 px-6 space-y-8 relative z-20">
        {/* Ay Özeti Widget - Redesigned to be simpler */}
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white p-6 rounded-[2.5rem] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)] border border-slate-100 flex flex-col gap-6"
        >
          <div className="flex items-center justify-between">
            <div className="flex flex-col">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-0.5">{t.monthSummary}</p>
              <h4 className="text-xl font-black tracking-tight text-slate-800">
                {new Date().toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { month: 'long' })}
              </h4>
            </div>
            <div className="flex items-center gap-2 bg-indigo-50 px-4 py-2 rounded-2xl">
              <Calendar size={14} className="text-indigo-600" />
              <span className="text-sm font-black text-indigo-600">
                {new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - currentDay} {t.remainingDays}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-1">
              <p className="text-[9px] font-bold text-slate-400 uppercase">{t.upcomingPayments}</p>
              <p className="text-lg font-black text-slate-800">
                {lang === 'tr' ? '₺' : lang === 'es' ? '€' : '$'}
                {subscriptions
                  .filter(s => s.billing_day >= currentDay)
                  .reduce((acc, sub) => acc + (sub.currency === 'USD' ? sub.price * 32.5 : sub.currency === 'EUR' ? sub.price * 35 : sub.price), 0)
                  .toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { maximumFractionDigits: 0 })}
              </p>
            </div>
            <div className="flex flex-col gap-1 border-l border-slate-100 pl-4">
              <p className="text-[9px] font-bold text-slate-400 uppercase">{t.pendingCount}</p>
              <p className="text-lg font-black text-slate-800">
                {subscriptions.filter(s => s.billing_day >= currentDay).length} <span className="text-[10px] text-slate-400 font-bold">SUBS</span>
              </p>
            </div>
          </div>
        </motion.div>

        {/* Calendar Widget */}
        {subscriptions.length > 0 && (
          <CalendarWidget
            subscriptions={subscriptions}
            lang={lang}
            getCategoryIcon={getCategoryIcon}
          />
        )}

        {/* List Section */}
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{t.paymentPlan}</h2>
            <span className="text-[10px] font-bold text-indigo-500">
              {isLoading ? t.loading : `${subscriptions.length} ${t.activeSubs}`}
            </span>
          </div>

          <div className="space-y-2 max-h-[500px] overflow-y-auto scrollbar-hide pb-4 pr-1">
            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center space-y-4">
                <Loader2 className="text-indigo-500 animate-spin" size={40} />
                <p className="text-sm text-slate-400 font-medium tracking-wide">{t.loading}</p>
              </div>
            ) : (
              <>
                <AnimatePresence initial={false}>
                  {sortedSubscriptions.map((sub, index) => {
                    const isUrgent = sub.billing_day >= currentDay && sub.billing_day <= currentDay + 3;
                    return (
                      <motion.div
                        key={sub.id}
                        layout
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={`group relative bg-white p-4 rounded-[2rem] border transition-all flex items-center justify-between ${
                          isUrgent 
                          ? 'border-indigo-100 bg-indigo-50/10' 
                          : 'border-slate-100/50 hover:border-slate-200'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                            isUrgent ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'bg-slate-50 text-slate-400'
                          }`}>
                            {getCategoryIcon(sub.category)}
                          </div>
                          
                          <div>
                            <h3 className="text-sm font-black text-slate-800 uppercase tracking-tight">{sub.service_name}</h3>
                            <div className="flex items-center gap-2 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                              <span className={isUrgent ? 'text-indigo-600' : ''}>
                                {sub.billing_day === currentDay ? t.today : t.everyMonth.replace('{day}', sub.billing_day.toString())}
                              </span>
                              {sub.is_trial && (
                                <span className="text-amber-500">{t.trial}</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <p className="text-sm font-black text-slate-900">
                              <span className="text-[10px] text-slate-400 mr-1 italic">
                                {sub.currency === 'TRY' ? '₺' : sub.currency === 'USD' ? '$' : '€'}
                              </span>
                              {sub.price.toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { minimumFractionDigits: 0 })}
                            </p>
                          </div>
                          
                          <button 
                            onClick={() => removeSubscription(sub.id)}
                            className="p-2 text-slate-200 hover:text-rose-500 transition-all"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>

                {subscriptions.length === 0 && (
                  <div className="py-20 text-center space-y-4">
                    <p className="text-sm font-black text-slate-300 uppercase tracking-widest">{t.noSubsTitle}</p>
                    <button onClick={() => setIsFormOpen(true)} className="text-indigo-600 text-xs font-black uppercase tracking-widest">{t.addFirst}</button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Quick Action: Add New */}
        <div className="px-2">
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setIsFormOpen(true)}
            className="w-full bg-slate-900 text-white p-5 rounded-[2rem] shadow-2xl flex items-center justify-center gap-3 font-black text-xs uppercase tracking-[0.2em] hover:bg-indigo-600 transition-all mt-[-1rem]"
          >
            <Plus size={18} />
            {t.newSub}
          </motion.button>
        </div>

        {/* Category Summary */}
        {subscriptions.length > 0 && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="bg-slate-50 p-8 rounded-[3rem] border border-slate-100"
          >
            <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-6">{t.distribution}</h3>
            <div className="space-y-4">
              {categorySummary.slice(0, 4).map((cat, i) => (
                <div key={cat.name} className="flex flex-col gap-2">
                  <div className="flex justify-between items-center text-[10px] font-black uppercase tracking-wider">
                    <span className="text-slate-600">{cat.name}</span>
                    <span className="text-slate-400">%{cat.percent.toFixed(0)}</span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${cat.percent}%` }}
                      className={`h-full ${i === 0 ? 'bg-indigo-500' : 'bg-slate-400'}`}
                    />
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[9px] font-medium text-slate-300 mt-8 text-center italic">
              {t.disclaimer}
            </p>
          </motion.div>
        )}
      </main>

      {/* FIXED ADD FORM MODAL POSITION */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/95 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="bg-white p-8 rounded-[3rem] shadow-2xl w-full max-w-lg relative"
            >
              <button 
                onClick={() => setIsFormOpen(false)}
                className="absolute top-6 right-6 text-slate-300 hover:text-rose-500 transition-colors p-2"
              >
                <Plus size={24} className="rotate-45" />
              </button>

              <div className="mb-8">
                <h3 className="text-xl font-black text-slate-800 tracking-tight">{t.newSub}</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{t.assistant}</p>
              </div>

              <form onSubmit={addSubscription} className="space-y-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] uppercase tracking-widest font-black text-slate-400 ml-2 mb-1 block">{t.serviceName}</label>
                    <input 
                      type="text" 
                      placeholder="Netflix..." 
                      className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold"
                      value={newSub.name}
                      onChange={(e) => setNewSub({...newSub, name: e.target.value})}
                      required
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-[9px] uppercase tracking-widest font-black text-slate-400 ml-2 mb-1 block">{t.price}</label>
                      <div className="space-y-2">
                        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
                          {(['TRY', 'USD', 'EUR'] as const).map(curr => (
                            <button
                              key={curr}
                              type="button"
                              onClick={() => setNewSub({...newSub, currency: curr})}
                              className={`flex-1 py-1.5 rounded-lg text-[9px] font-black transition-all ${
                                newSub.currency === curr ? 'bg-indigo-600 text-white shadow-sm' : 'text-slate-400 hover:bg-white/50'
                              }`}
                            >
                              {curr}
                            </button>
                          ))}
                        </div>
                        <div className="relative">
                          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-black text-slate-400">
                            {newSub.currency === 'TRY' ? '₺' : newSub.currency === 'USD' ? '$' : '€'}
                          </span>
                          <input 
                            type="number" 
                            step="0.01"
                            placeholder="0" 
                            className="w-full p-4 pl-10 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold"
                            value={newSub.price}
                            onChange={(e) => setNewSub({...newSub, price: e.target.value})}
                            required
                          />
                        </div>
                      </div>
                    </div>
                    <div>
                      <label className="text-[9px] uppercase tracking-widest font-black text-slate-400 ml-2 mb-1 block">{t.billingDay}</label>
                      <div className="space-y-2">
                        <div className="h-[34px]" /> {/* Spacer to align with currency toggle */}
                        <input 
                          type="number" 
                          min="1" 
                          max="31"
                          placeholder="1-31" 
                          className="w-full p-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:border-indigo-500 focus:bg-white outline-none transition-all text-slate-800 font-bold"
                          value={newSub.day}
                          onChange={(e) => setNewSub({...newSub, day: e.target.value})}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] uppercase tracking-widest font-black text-slate-400 ml-2 mb-1 block">{t.category}</label>
                    <div className="grid grid-cols-4 gap-2">
                      {CATEGORIES.map(cat => (
                        <button
                          key={cat}
                          type="button"
                          onClick={() => setNewSub({...newSub, category: cat})}
                          className={`py-2.5 px-2 rounded-xl text-[9px] font-black uppercase tracking-wider transition-all flex flex-col items-center gap-1 ${
                            newSub.category === cat 
                              ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' 
                              : 'bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-100'
                          }`}
                        >
                          {getCategoryIcon(cat)}
                          <span className="truncate w-full text-center">{cat}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-100">
                    <div className={`w-10 h-5 rounded-full relative cursor-pointer transition-colors ${newSub.is_trial ? 'bg-indigo-600' : 'bg-slate-200'}`} onClick={() => setNewSub({...newSub, is_trial: !newSub.is_trial})}>
                      <div className={`absolute top-0.5 w-4 h-4 bg-white rounded-full transition-all ${newSub.is_trial ? 'right-0.5' : 'left-0.5'}`} />
                    </div>
                    <div className="flex flex-col">
                      <span className="text-[9px] font-black uppercase text-slate-600 tracking-widest leading-none">{t.trialMode}</span>
                      <span className="text-[8px] font-bold text-slate-400 mt-1">{t.trialDesc}</span>
                    </div>
                  </div>
                </div>

                <div className="pt-4 flex gap-4">
                  <button 
                    type="button"
                    onClick={() => setIsFormOpen(false)}
                    className="flex-1 bg-slate-50 text-slate-400 p-4 rounded-2xl font-black text-[10px] uppercase tracking-widest"
                  >
                    {t.cancel}
                  </button>
                  <button 
                    type="submit" 
                    className="flex-[2] bg-slate-900 text-white p-4 rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-xl hover:bg-indigo-600 transition-all"
                  >
                    {t.save}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Dashboard;
