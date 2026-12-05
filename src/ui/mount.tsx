import { StrictMode, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { useSyncOnOpen, useThemeEffect } from './hooks';

// System theme before first paint avoids a flash; the saved preference applies after load.
document.documentElement.dataset.theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

function Shell({ children }: { children: ReactNode }) {
  useThemeEffect();
  useSyncOnOpen();
  return <>{children}</>;
}

export function mount(node: ReactNode): void {
  const root = document.getElementById('root');
  if (!root) throw new Error('Missing #root');
  createRoot(root).render(
    <StrictMode>
      <Shell>{node}</Shell>
    </StrictMode>,
  );
}
