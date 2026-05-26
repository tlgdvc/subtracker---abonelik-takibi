import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Subscription } from '../types';

interface CalendarWidgetProps {
  subscriptions: Subscription[];
  lang: 'tr' | 'en' | 'es';
  getCategoryIcon: (category: string) => React.ReactNode;
}

const CalendarWidget: React.FC<CalendarWidgetProps> = ({
  subscriptions,
  lang,
  getCategoryIcon
}) => {
  const today = new Date();
  const [currentMonth, setCurrentMonth] = useState(today.getMonth());
  const [currentYear, setCurrentYear] = useState(today.getFullYear());
  const [selectedDay, setSelectedDay] = useState<number | null>(null);

  const t = useMemo(() => ({
    tr: {
      title: 'Ödeme Takvimi',
      subtitle: 'Abonelik yenileme günlerin',
      noPayment: 'Bu gün ödeme yok',
      totalDay: 'Günlük Toplam',
      days: ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'],
      months: ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
               'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'],
      everyMonth: 'Her ayın {day}. günü',
    },
    en: {
      title: 'Payment Calendar',
      subtitle: 'Subscription renewal dates',
      noPayment: 'No payment this day',
      totalDay: 'Daily Total',
      days: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      months: ['January', 'February', 'March', 'April', 'May', 'June',
               'July', 'August', 'September', 'October', 'November', 'December'],
      everyMonth: 'Day {day} of each month',
    },
    es: {
      title: 'Calendario de Pagos',
      subtitle: 'Fechas de renovación de suscripciones',
      noPayment: 'Sin pagos este día',
      totalDay: 'Total Diario',
      days: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
      months: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
               'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
      everyMonth: 'Día {day} de cada mes',
    }
  }[lang]), [lang]);

  // Build a map: day -> subscriptions
  const daySubsMap = useMemo(() => {
    const map: Record<number, Subscription[]> = {};
    subscriptions.forEach(sub => {
      const day = sub.billing_day;
      if (!map[day]) map[day] = [];
      map[day].push(sub);
    });
    return map;
  }, [subscriptions]);

  // Calendar grid calculations
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOfWeek = (() => {
    const d = new Date(currentYear, currentMonth, 1).getDay();
    return d === 0 ? 6 : d - 1; // Convert Sun=0 to Mon-first format
  })();

  const calendarDays: (number | null)[] = useMemo(() => {
    const days: (number | null)[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);
    while (days.length % 7 !== 0) days.push(null);
    return days;
  }, [daysInMonth, firstDayOfWeek]);

  const isToday = (day: number) =>
    day === today.getDate() &&
    currentMonth === today.getMonth() &&
    currentYear === today.getFullYear();

  const goToPrevMonth = () => {
    if (currentMonth === 0) {
      setCurrentMonth(11);
      setCurrentYear(y => y - 1);
    } else {
      setCurrentMonth(m => m - 1);
    }
    setSelectedDay(null);
  };

  const goToNextMonth = () => {
    if (currentMonth === 11) {
      setCurrentMonth(0);
      setCurrentYear(y => y + 1);
    } else {
      setCurrentMonth(m => m + 1);
    }
    setSelectedDay(null);
  };

  const selectedSubs = selectedDay ? (daySubsMap[selectedDay] || []) : [];

  // Dot color based on how many subs on that day
  const getDotColor = (count: number) => {
    if (count === 1) return 'bg-indigo-500';
    if (count === 2) return 'bg-amber-500';
    return 'bg-rose-500';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-white rounded-[2.5rem] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.1)] border border-slate-100 overflow-hidden"
    >
      {/* Header */}
      <div className="p-6 pb-3">
        <div className="flex items-center justify-between mb-1">
          <div>
            <p className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">{t.title}</p>
            <p className="text-[9px] font-bold text-slate-300 mt-0.5">{t.subtitle}</p>
          </div>
        </div>

        {/* Month Navigation */}
        <div className="flex items-center justify-between mt-4">
          <button
            onClick={goToPrevMonth}
            className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-indigo-50 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all"
          >
            <ChevronLeft size={16} />
          </button>
          <h4 className="text-sm font-black text-slate-700 tracking-tight">
            {t.months[currentMonth]} {currentYear}
          </h4>
          <button
            onClick={goToNextMonth}
            className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-indigo-50 flex items-center justify-center text-slate-400 hover:text-indigo-600 transition-all"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {/* Day headers */}
      <div className="grid grid-cols-7 px-4 pb-1">
        {t.days.map(day => (
          <div key={day} className="text-center text-[8px] font-black uppercase tracking-widest text-slate-300 py-1">
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 px-4 pb-2 gap-y-0.5">
        {calendarDays.map((day, idx) => {
          if (day === null) {
            return <div key={`empty-${idx}`} className="aspect-square" />;
          }

          const hasSubs = !!daySubsMap[day] && daySubsMap[day].length > 0;
          const subCount = daySubsMap[day]?.length || 0;
          const todayHighlight = isToday(day);
          const isSelected = selectedDay === day;

          return (
            <button
              key={day}
              onClick={() => setSelectedDay(isSelected ? null : day)}
              className={`aspect-square flex flex-col items-center justify-center rounded-xl relative transition-all text-xs font-bold ${
                isSelected
                  ? 'bg-indigo-600 text-white scale-110 shadow-lg shadow-indigo-200'
                  : todayHighlight
                    ? 'bg-slate-900 text-white'
                    : hasSubs
                      ? 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100'
                      : 'text-slate-400 hover:bg-slate-50'
              }`}
            >
              <span className="leading-none">{day}</span>
              {hasSubs && !isSelected && (
                <div className="flex gap-0.5 mt-0.5">
                  {Array.from({ length: Math.min(subCount, 3) }).map((_, i) => (
                    <span
                      key={i}
                      className={`w-1 h-1 rounded-full ${
                        todayHighlight ? 'bg-indigo-400' : getDotColor(subCount)
                      }`}
                    />
                  ))}
                </div>
              )}
              {hasSubs && isSelected && (
                <div className="flex gap-0.5 mt-0.5">
                  {Array.from({ length: Math.min(subCount, 3) }).map((_, i) => (
                    <span key={i} className="w-1 h-1 rounded-full bg-white/60" />
                  ))}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Day Detail Panel */}
      <AnimatePresence>
        {selectedDay !== null && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-slate-100"
          >
            <div className="p-5 space-y-3">
              {selectedSubs.length > 0 ? (
                <>
                  {selectedSubs.map(sub => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between bg-slate-50 p-3 rounded-2xl"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-600 flex items-center justify-center">
                          {getCategoryIcon(sub.category)}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-700 uppercase tracking-tight">{sub.service_name}</p>
                          <p className="text-[8px] font-bold text-slate-400 uppercase tracking-wider">
                            {t.everyMonth.replace('{day}', sub.billing_day.toString())}
                          </p>
                        </div>
                      </div>
                      <p className="text-sm font-black text-slate-800">
                        <span className="text-[10px] text-slate-400 mr-0.5">
                          {sub.currency === 'TRY' ? '₺' : sub.currency === 'USD' ? '$' : '€'}
                        </span>
                        {sub.price.toLocaleString(lang === 'tr' ? 'tr-TR' : lang === 'es' ? 'es-ES' : 'en-US', { minimumFractionDigits: 0 })}
                      </p>
                    </div>
                  ))}
                </>
              ) : (
                <div className="text-center py-4">
                  <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">{t.noPayment}</p>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default CalendarWidget;
