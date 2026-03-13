import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  className?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    this.props.onError?.(error, errorInfo);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <div
          className={cn(
            'flex min-h-[400px] flex-col items-center justify-center rounded-lg border border-danger-200 bg-danger-50/30 px-6 py-16 text-center',
            this.props.className
          )}
        >
          <div className="rounded-full bg-danger-100 p-4">
            <AlertTriangle className="h-12 w-12 text-danger-600" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-gray-900">
            Une erreur s'est produite
          </h2>
          <p className="mt-2 max-w-md text-sm text-gray-600">
            {this.state.error.message}
          </p>
          <Button
            onClick={this.handleRetry}
            variant="outline"
            className="mt-6 gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </Button>
        </div>
      );
    }

    return this.props.children;
  }
}
