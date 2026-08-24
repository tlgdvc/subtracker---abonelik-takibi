import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
}

export default class AppErrorBoundary extends Component<Props, State> {
  declare readonly props: Readonly<Props>;
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // A production error service can be connected here without logging private user data.
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const lang = document.documentElement.lang;
    const title =
      lang === 'en'
        ? 'Subly could not open safely.'
        : lang === 'es'
          ? 'Subly no pudo abrirse de forma segura.'
          : 'Subly güvenli şekilde açılamadı.';
    const action = lang === 'en' ? 'Try again' : lang === 'es' ? 'Intentar de nuevo' : 'Tekrar dene';
    return (
      <main className="grid min-h-screen place-items-center bg-slate-50 p-6">
        <section className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-7 text-center shadow-sm">
          <p className="text-xl font-extrabold text-slate-950">{title}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-6 min-h-12 rounded-2xl bg-slate-950 px-6 text-sm font-bold text-white"
          >
            {action}
          </button>
        </section>
      </main>
    );
  }
}
