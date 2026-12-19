import { Component } from 'react';

// React only supports error boundaries as class components.
export default class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error(error, info.componentStack);
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <div role="alert" className="p-6 text-center">
        <p className="mb-4">Something went wrong on this page.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-md bg-accent px-4 py-2 text-accent-contrast"
        >
          Reload
        </button>
      </div>
    );
  }
}
