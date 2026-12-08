// Contrato en ../../../../engineering/specs/14-react.md

import type { ReactNode } from 'react';

export interface ReactCellEntry {
  mountId: number;
  host: HTMLElement;
  render: () => ReactNode;
}

export class ReactCellRegistry {
  private entries = new Map<number, ReactCellEntry>();
  private snapshot: ReactCellEntry[] = [];
  private listeners = new Set<() => void>();
  private nextMountId = 0;

  onDeferredContent: (() => void) | null = null;

  private notify(): void {
    this.snapshot = Array.from(this.entries.values());
    this.listeners.forEach((listener) => listener());
  }

  mount(host: HTMLElement, render: () => ReactNode): number {
    const mountId = this.nextMountId++;
    this.entries.set(mountId, { mountId, host, render });
    this.onDeferredContent?.();
    this.notify();
    return mountId;
  }

  unmount(mountId: number): void {
    if (this.entries.delete(mountId)) this.notify();
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): ReactCellEntry[] => this.snapshot;
}
