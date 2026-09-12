'use client';

import React from 'react';
import Image from 'next/image';
import { cn } from '../../lib/utils';

export type LogoSize = 'sm' | 'md' | 'lg' | 'xl';

interface BrandLogoProps {
  size?: LogoSize;
  showText?: boolean;
  showTagline?: boolean;
  className?: string;
}

const SIZE_MAP: Record<LogoSize, { px: number; titleSize: string; taglineSize: string }> = {
  sm: { px: 28, titleSize: '0.9375rem', taglineSize: '0.625rem' },
  md: { px: 36, titleSize: '1.125rem', taglineSize: '0.6875rem' },
  lg: { px: 44, titleSize: '1.375rem', taglineSize: '0.75rem' },
  xl: { px: 56, titleSize: '1.75rem', taglineSize: '0.875rem' },
};

export function BrandLogo({
  size = 'md',
  showText = true,
  showTagline = true,
  className,
}: BrandLogoProps) {
  const config = SIZE_MAP[size];

  return (
    <div
      className={cn('inline-flex items-center gap-3 select-none', className)}
      style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}
    >
      <Image
        src="/brand/oncampus-logo.png"
        alt="OnCampus Logo"
        width={config.px}
        height={config.px}
        priority
        style={{
          width: `${config.px}px`,
          height: `${config.px}px`,
          objectFit: 'contain',
        }}
      />
      {showText && (
        <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
          <span
            style={{
              fontSize: config.titleSize,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              color: 'var(--text-primary)',
            }}
          >
            OnCampus
          </span>
          {showTagline && (
            <span
              style={{
                fontSize: config.taglineSize,
                color: 'var(--text-muted)',
                fontWeight: 500,
                marginTop: '1px',
              }}
            >
              A Safer, Smarter Campus
            </span>
          )}
        </div>
      )}
    </div>
  );
}
