/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import HomeMemory from './components/HomeMemory';
import AuthScreen from './components/AuthScreen';
import AppErrorBoundary from './components/AppErrorBoundary';
import { I18nProvider } from './lib/i18n';
import { isSupabaseConfigured, supabase } from './lib/supabase';

function AppContent() {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [passwordRecovery, setPasswordRecovery] = useState(false);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    void supabase.auth.getSession().then(({ data }) => {
      if (active) {
        setSession(data.session);
        setLoading(false);
      }
    });
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setPasswordRecovery(true);
      setSession(nextSession);
      setLoading(false);
    });
    return () => {
      active = false;
      data.subscription.unsubscribe();
    };
  }, []);

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-[#f5f6f8] text-sm font-bold text-slate-500">Subly hazırlanıyor…</div>;
  }
  if (passwordRecovery && session) {
    return <AuthScreen initialMode="update" onPasswordUpdated={() => setPasswordRecovery(false)} />;
  }
  if (isSupabaseConfigured && !session) return <AuthScreen />;
  return <div id="app-container"><HomeMemory userId={session?.user.id} userEmail={session?.user.email} onSignOut={session ? () => supabase?.auth.signOut() : undefined} /></div>;
}

export default function App() {
  return (
    <AppErrorBoundary>
      <I18nProvider>
        <AppContent />
      </I18nProvider>
    </AppErrorBoundary>
  );
}
