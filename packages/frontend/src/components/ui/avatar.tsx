'use client';

import React from 'react';
import Image from 'next/image';
import { cn } from '../../lib/utils';

export type AvatarSize = 'sm' | 'md' | 'lg';

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  name?: string;
  src?: string;
  size?: AvatarSize;
  status?: 'online' | 'offline' | 'busy';
}

export function Avatar({
  name,
  src,
  size = 'md',
  status,
  className,
  style,
  ...props
}: AvatarProps) {
  const sizeMap: Record<AvatarSize, { px: number; font: string; dot: string }> = {
    sm: { px: 32, font: '0.75rem', dot: '8px' },
    md: { px: 40, font: '0.875rem', dot: '10px' },
    lg: { px: 48, font: '1.125rem', dot: '12px' },
  };

  const getInitials = (n?: string): string => {
    if (!n) return 'U';
    const parts = n.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const currentSize = sizeMap[size];

  return (
    <div
      className={cn('oncampus-avatar', className)}
      style={{
        position: 'relative',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: `${currentSize.px}px`,
        height: `${currentSize.px}px`,
        borderRadius: 'var(--radius-full)',
        backgroundColor: 'var(--brand-subtle)',
        color: 'var(--brand-primary)',
        fontWeight: 600,
        fontSize: currentSize.font,
        userSelect: 'none',
        flexShrink: 0,
        ...style,
      }}
      {...props}
    >
      {src ? (
        <Image
          src={src}
          alt={name || 'Avatar'}
          fill
          sizes={`${currentSize.px}px`}
          style={{ objectFit: 'cover', borderRadius: 'var(--radius-full)' }}
        />
      ) : (
        <span>{getInitials(name)}</span>
      )}

      {status && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            bottom: '0',
            right: '0',
            width: currentSize.dot,
            height: currentSize.dot,
            borderRadius: 'var(--radius-full)',
            border: '2px solid var(--bg-surface-card)',
            backgroundColor:
              status === 'online'
                ? 'var(--color-success)'
                : status === 'busy'
                  ? 'var(--color-danger)'
                  : 'var(--text-muted)',
          }}
        />
      )}
    </div>
  );
}
