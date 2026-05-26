export interface Subscription {
  id: string;
  service_name: string;
  price: number;
  currency: 'TRY' | 'USD' | 'EUR';
  billing_day: number;
  category: Category;
  is_trial?: boolean;
  trial_end_date?: string;
}

export type Category = 'Eğlence' | 'Yaşam' | 'Eğitim' | 'Teknoloji' | 'Sağlık' | 'İş' | 'Diğer';

export const CATEGORIES: Category[] = ['Eğlence', 'Yaşam', 'Eğitim', 'Teknoloji', 'Sağlık', 'İş', 'Diğer'];

export const EXCHANGE_RATES = {
  TRY: 1,
  USD: 34.5, // Örnek kur
  EUR: 37.2  // Örnek kur
};
