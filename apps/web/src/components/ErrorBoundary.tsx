import { Component, ErrorInfo, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ErrorState } from './ui/states';

interface Props {
  children: ReactNode;
}
interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Unhandled UI error', error, info.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center p-4">
          <ErrorState
            title="Something went wrong"
            description="An unexpected error occurred. You can reload the page to try again."
            action={
              <Link to="/" className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
                Back to home
              </Link>
            }
          />
        </div>
      );
    }
    return this.props.children;
  }
}