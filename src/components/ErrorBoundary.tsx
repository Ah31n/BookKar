import { Component, type ReactNode } from "react";

interface State {
  error: Error | null;
}

// If anything throws during render we show a visible card instead of a white page.
export default class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-paper px-4">
          <div className="w-full max-w-md rounded-2xl border-2 border-ink bg-white p-6 shadow-hard">
            <div className="mb-3 flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border-2 border-ink bg-[#FF8A80] text-lg">!</span>
              <h1 className="headline text-2xl">Something broke</h1>
            </div>
            <p className="text-[14px] font-semibold text-ink/70">
              The app hit an unexpected error. Try refreshing — if it keeps happening, tell us what you see below.
            </p>
            <pre className="mt-3 max-h-40 overflow-auto rounded-xl border-2 border-ink/20 bg-paper p-3 text-[12px] text-ink/70">
              {this.state.error.message}
            </pre>
            <button onClick={() => window.location.reload()} className="btn-primary mt-4 w-full">
              Refresh BookKar
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
