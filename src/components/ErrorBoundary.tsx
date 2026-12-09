import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || "Noma'lum xatolik" };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#14151C] text-white flex items-center justify-center p-6">
          <div className="card-surface p-6 max-w-sm w-full text-center space-y-4">
            <div className="text-4xl">⚠️</div>
            <h1 className="text-xl font-bold">Kutilmagan xatolik yuz berdi</h1>
            <p className="text-sm text-[#9CA3AF]">
              Ilova vaqtincha to‘xtadi. Sahifani qayta yuklab ko‘ring.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] rounded-2xl bg-[#C8F53A] text-[#14151C] font-bold text-sm px-4 py-3 active:scale-[0.96] transition-transform"
            >
              Qayta yuklash
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
