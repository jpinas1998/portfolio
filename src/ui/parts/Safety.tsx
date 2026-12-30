import { Component, type ReactNode } from 'react';

interface SafetyProps {
  /** What is shown if the children break or cannot be downloaded. */
  fallback: ReactNode;
  children: ReactNode;
}

/** A failure in the game must not take the CV with it. */
export class Safety extends Component<SafetyProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}
