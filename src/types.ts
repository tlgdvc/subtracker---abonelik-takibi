import { Session } from '@supabase/supabase-js';

export interface Subscription {
  id: string;
  service_name: string;
  price: number;
  currency: Currency;
  billing_day: number;
  category: Category;
  is_trial?: boolean;
  trial_end_date?: string;
}

export type AssetStatus = 'active' | 'service' | 'stored' | 'sold';

export type AssetCategory =
  | 'Elektronik'
  | 'Beyaz Eşya'
  | 'Mutfak'
  | 'Ulaşım'
  | 'Ev'
  | 'Spor'
  | 'Diğer';

export interface HomeAsset {
  id: string;
  householdId: string;
  name: string;
  category: AssetCategory;
  brand?: string;
  model?: string;
  room?: string;
  purchaseDate?: string;
  purchasePrice?: number;
  currency: Currency;
  warrantyEndDate?: string;
  serialNumber?: string;
  status: AssetStatus;
  note?: string;
  documents: AssetDocument[];
  maintenance: MaintenanceRecord[];
}

export interface AssetDocument {
  id: string;
  name: string;
  kind: 'receipt' | 'warranty' | 'manual' | 'service' | 'photo' | 'other';
  size: number;
  addedAt: string;
  dataUrl?: string;
}

export interface MaintenanceRecord {
  id: string;
  title: string;
  date: string;
  cost?: number;
  note?: string;
  nextDate?: string;
}

export interface Household {
  id: string;
  name: string;
  type: 'home' | 'office' | 'summer-house' | 'other';
  createdAt: string;
}

export type BillCategory = 'Elektrik' | 'Su' | 'Doğalgaz' | 'İnternet' | 'Telefon' | 'Aidat' | 'Diğer';

export interface HomeBill {
  id: string;
  householdId: string;
  name: string;
  category: BillCategory;
  amount: number;
  currency: Currency;
  dueDate: string;
  isPaid: boolean;
  recurring: boolean;
  note?: string;
  lastPaidAt?: string;
}

export interface PaymentRecord {
  id: string;
  householdId: string;
  billId: string;
  billName: string;
  amount: number;
  currency: Currency;
  dueDate: string;
  paidAt: string;
}

export interface HomeSubscription extends Subscription {
  householdId: string;
  billingCycle: 'monthly' | 'yearly' | 'weekly' | 'quarterly';
  nextPaymentDate: string;
  active: boolean;
  note?: string;
}

export interface ReminderPreferences {
  enabled: boolean;
  paymentDaysBefore: number;
  warrantyDaysBefore: number;
  maintenanceDaysBefore: number;
}

export type Currency = 'TRY' | 'USD' | 'EUR';

export type Category = 'Eğlence' | 'Yaşam' | 'Eğitim' | 'Teknoloji' | 'Sağlık' | 'İş' | 'Diğer';

export const CATEGORIES: Category[] = ['Eğlence', 'Yaşam', 'Eğitim', 'Teknoloji', 'Sağlık', 'İş', 'Diğer'];

export const CURRENCIES: Currency[] = ['TRY', 'USD', 'EUR'];

export const getCurrencySymbol = (currency: Currency): string => {
  switch (currency) {
    case 'TRY': return '₺';
    case 'USD': return '$';
    case 'EUR': return '€';
  }
};

export const getLocale = (lang: Lang): string => {
  switch (lang) {
    case 'tr': return 'tr-TR';
    case 'en': return 'en-US';
    case 'es': return 'es-ES';
  }
};

export type Lang = 'tr' | 'en' | 'es';

export type AppSession = Session | null;

export interface SupabaseSubscriptionRow {
  id: string;
  user_id: string;
  service_name: string;
  name?: string;
  price: number;
  currency: string;
  billing_day: number;
  category: string;
  is_trial: boolean;
  trial_end_date: string | null;
  created_at: string;
}
