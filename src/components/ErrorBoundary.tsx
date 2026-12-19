import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

// Catch unexpected rendering or database errors cleanly
export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readableMessage = error.message || 'An unexpected application error occurred.';
    try {
      const parsedError = JSON.parse(error.message);
      if (parsedError?.error) {
        readableMessage = `Database access error (${parsedError.operationType || 'request'}): ${parsedError.error}`;
      }
    } catch {
      // Keep plain error text when message is not JSON
    }
    return { hasError: true, message: readableMessage };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('TrackTales ErrorBoundary caught:', error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
          <div className="max-w-lg w-full bg-[#FFFFFF] border border-[#E2E8F0] rounded-xl p-8">
            <h1 className="fontDisplay text-2xl font-semibold text-[#0F172A]">
              Something interrupted the adventure feed
            </h1>
            <p className="mt-3 text-sm text-[#475569] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 px-4 py-2 text-sm font-medium text-[#FFFFFF] bg-[#065F46] rounded-lg hover:bg-[#064E3B] transition-colors"
            >
              Reload TrackTales
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}