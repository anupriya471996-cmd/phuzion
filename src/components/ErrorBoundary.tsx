import {Component, type ErrorInfo, type ReactNode} from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('App error boundary caught:', error, info);
  }

  public render() {
    if (this.state.hasError) {
      let friendly = 'Something went wrong while loading the page. Please try reloading.';
      if (this.state.message.includes('Quota exceeded')) {
        friendly =
          'Daily database quota has been reached. It resets at midnight Pacific time.';
      } else if (this.state.message.includes('Missing or insufficient permissions')) {
        friendly =
          'Your account does not have permission to view this data. Please sign in with the cafe owner Google account.';
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FAF8F6] px-4 py-12">
          <div className="max-w-md w-full bg-white border border-[#E4DDD5] rounded-xl p-7 text-center space-y-4">
            <h1 className="font-display text-3xl font-semibold text-[#261E24]">
              Unable to load view
            </h1>
            <p className="text-sm text-[#655B57] leading-relaxed">{friendly}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-[#261E24] hover:bg-[#3A2D36] text-white text-xs font-medium transition-colors"
            >
              Reload App
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
