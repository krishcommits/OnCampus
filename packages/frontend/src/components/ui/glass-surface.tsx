'use client';

import React from 'react';
import { cn } from '../../lib/utils';

export type GlassLevel = 'nav' | 'panel' | 'modal';

export interface GlassSurfaceProps extends React.HTMLAttributes<HTMLDivElement> {
  level?: GlassLevel;
  interactive?: boolean;
}

export function GlassSurface({
  children,
  level = 'panel',
  interactive = false,
  className,
  style,
  ...props
}: GlassSurfaceProps) {
  const levelClasses: Record<GlassLevel, string> = {
    nav: 'glass-nav',
    panel: 'glass-panel',
    modal: 'glass-modal',
  };

  return (
    <div
      className={cn(levelClasses[level], interactive && 'oncampus-glass-interactive', className)}
      style={{
        transition: interactive
          ? 'transform var(--transition-fast), box-shadow var(--transition-fast)'
          : undefined,
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
