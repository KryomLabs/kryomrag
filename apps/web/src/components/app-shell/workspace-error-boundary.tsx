"use client";

import { Component, type ErrorInfo, type ReactNode } from "react";
import { Button, Icon } from "@kryomrag/ui";

interface WorkspaceErrorBoundaryProps {
  children: ReactNode;
}

interface WorkspaceErrorBoundaryState {
  hasError: boolean;
}

export class WorkspaceErrorBoundary extends Component<
  WorkspaceErrorBoundaryProps,
  WorkspaceErrorBoundaryState
> {
  state: WorkspaceErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): WorkspaceErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Workspace render failed", error, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full items-center justify-center p-6">
          <div className="max-w-sm text-center">
            <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-danger-soft text-danger">
              <Icon name="alert" size={20} />
            </span>
            <h1 className="mt-3 text-sm font-semibold">
              Workspace could not load
            </h1>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              The center workspace hit an unexpected UI error. Navigation is
              still available.
            </p>
            <Button
              className="mt-4"
              onClick={() => this.setState({ hasError: false })}
              size="sm"
              variant="secondary"
            >
              <Icon name="refresh" size={14} />
              Try again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
