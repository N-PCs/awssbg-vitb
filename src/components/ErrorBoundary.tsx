import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Top-level error boundary so unexpected rendering errors on any page
 * render a clean recovery screen instead of a blank or crashed view.
 */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected display error occurred.',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8FAFD] dark:bg-[#0B1220] text-[#1B2C4E] dark:text-[#E6EEF9] flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-2xl bg-white dark:bg-[#111B2E] border border-[#D8E3F2] dark:border-[#243554] p-7 text-center shadow-xl space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-[#2B5797] dark:text-[#60A5FA]">
              AWS SBG VIT Bhopal
            </p>
            <h1 className="text-3xl uppercase tracking-wider" style={{ fontFamily: "'Bebas Neue', sans-serif" }}>
              Something went wrong
            </h1>
            <p className="text-xs text-[#232F3E]/80 dark:text-[#CBD5E1]/80 leading-relaxed">
              {this.state.errorMessage}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  this.setState({ hasError: false, errorMessage: '' });
                  window.history.pushState({}, '', '/');
                  window.location.reload();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#2B5797] hover:bg-[#1B2C4E] text-white text-xs font-bold uppercase tracking-wider transition"
              >
                Reload Home
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
