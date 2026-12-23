import {Component, type ErrorInfo, type ReactNode} from 'react';
import {RotateCcw} from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {hasError: false};

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return {hasError: true};
  }

  public componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Error UI is shown below without exposing internal stack traces.
  }

  public render() {
    if (this.state.hasError) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-[#0e1320] px-4 py-12 text-[#ece8f2]">
          <section className="surface-card max-w-md rounded-2xl p-8 text-center">
            <p className="font-mono text-xs text-[#d9b675]">Архив EMS · Династия</p>
            <h1 className="mt-2 text-3xl font-semibold">Что-то сбилось на экране</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#a8a2bc]">
              Твой прогресс сохранён в браузере. Попробуй просто перезагрузить страницу.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#a63a4b] px-5 py-2.5 text-sm font-semibold text-[#f8f5fb] transition-colors hover:bg-[#bd4659]"
            >
              <RotateCcw aria-hidden="true" className="h-4 w-4" />
              Перезагрузить
            </button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}
