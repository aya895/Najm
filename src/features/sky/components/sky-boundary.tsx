"use client";

import * as React from "react";

type Props = { onError: (error: Error) => void; children: React.ReactNode };

type State = { failed: boolean };

/**
 * Catches render/creation errors from the R3F canvas (for example a lost WebGL context) and
 * lets the explorer switch to its accessible fallback instead of crashing the route.
 */
export class SkyBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    this.props.onError(error);
  }

  render(): React.ReactNode {
    if (this.state.failed) return null;
    return this.props.children;
  }
}
