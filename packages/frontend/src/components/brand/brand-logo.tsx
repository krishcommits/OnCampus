'use client';

import React from 'react';
import Image from 'next/image';
import { cn } from '../../lib/utils';

export type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

interface BrandLogoProps {
  size?: LogoSize;
  showText?: boolean;
  className?: string;
}

const SIZE_MAP: Record<LogoSize, { px: number; textClass: string }> = {
  sm: { px: 24, textClass: 'text-subheading' },
  md: { px: 32, textClass: 'text-section-heading' },
  lg: { px: 44, textClass: 'text-page-title' },
  xl: { px: 64, textClass: 'text-display-hero' },
};

export function BrandLogo({ size = 'md', showText = true, className }: BrandLogoProps) {
  const config = SIZE_MAP[size];

  return (
    <div
      className={cn('inline-flex items-center gap-3 select-none', className)}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}
    >
      <Image
        src="/brand/oncampus-logo.png"
        alt="OnCampus"
        width={config.px}
        height={config.px}
        priority
        style={{
          width: `${config.px}px`,
          height: `${config.px}px`,
          objectFit: 'contain',
          borderRadius: size === 'xl' ? '12px' : '6px',
        }}
      />
      {showText && (
        <span
          className={cn(config.textClass)}
          style={{
            fontWeight: 700,
            letterSpacing: '-0.02em',
            color: 'var(--text-primary)',
          }}
        >
          OnCampus
        </span>
      )}
    </div>
  );
}
