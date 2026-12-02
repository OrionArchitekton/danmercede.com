import React, { createContext, useContext } from 'react';
import type { WorkShowcase } from '../types';

const WorkShowcaseContext = createContext<WorkShowcase | null>(null);

export interface WorkShowcaseProviderProps {
  initialShowcase?: WorkShowcase | null;
  children?: React.ReactNode;
}

export const WorkShowcaseProvider: React.FC<WorkShowcaseProviderProps> = ({
  initialShowcase = null,
  children,
}) => (
  <WorkShowcaseContext.Provider value={initialShowcase}>
    {children}
  </WorkShowcaseContext.Provider>
);

export function useInitialWorkShowcase(slug: string | undefined): WorkShowcase | null {
  const initial = useContext(WorkShowcaseContext);
  if (!initial || !slug) return null;
  const normalized = slug.replace(/^\/+|\/+$/g, '').toLowerCase();
  return initial.slug === normalized ? initial : null;
}
