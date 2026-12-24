import { Component } from "react";
import { AlertTriangle, RotateCw } from "lucide-react";

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error, info) {
    console.error("Application error boundary caught:", error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false });
    window.location.assign("/");
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh flex-col items-center justify-center bg-[#09090B] px-4 text-center text-zinc-100">
          <div className="w-full max-w-md rounded-xl border border-[#27272A] bg-[#141416] p-6">
            <div className="mx-auto grid size-10 place-items-center rounded-lg border border-red-500/25 bg-red-500/10 text-red-400">
              <AlertTriangle size={18} />
            </div>
            <h1 className="mt-4 text-base font-medium tracking-tight text-zinc-100">
              Something went wrong
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-zinc-400">
              TaskLoom encountered an unexpected rendering error. Reloading the
              workspace will restore your session.
            </p>
            <button
              type="button"
              onClick={this.handleReset}
              className="mt-6 inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-[#FAFAFA] px-4 text-sm font-medium text-[#09090B] transition-colors hover:bg-zinc-200"
            >
              <RotateCw size={14} />
              Reload TaskLoom
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
