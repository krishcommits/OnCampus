'use client';

import React, { useState, useEffect } from 'react';
import { getClientAuthHeaders } from '../../lib/api-client';

interface AuthenticatedImageProps {
  src: string;
  alt: string;
  className?: string;
  thumbnailClassName?: string;
  style?: React.CSSProperties;
  thumbnailStyle?: React.CSSProperties;
  showPreviewOnClick?: boolean;
}

export const AuthenticatedImage: React.FC<AuthenticatedImageProps> = ({
  src,
  alt,
  className = '',
  thumbnailClassName = '',
  style,
  thumbnailStyle,
  showPreviewOnClick = true,
}) => {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [showModal, setShowModal] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    let createdUrl: string | null = null;

    async function loadImage() {
      if (!src) {
        setError(true);
        setLoading(false);
        return;
      }

      if (src.startsWith('data:')) {
        setBlobUrl(src);
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError(false);
        const authHeaders = await getClientAuthHeaders();
        const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
        const fullUrl = src.startsWith('http') ? src : `${apiBase}${src}`;

        const res = await fetch(fullUrl, {
          headers: authHeaders,
          credentials: 'include',
        });

        if (!res.ok) {
          throw new Error(`Failed to load image: ${res.status}`);
        }

        const blob = await res.blob();
        if (active) {
          createdUrl = URL.createObjectURL(blob);
          setBlobUrl(createdUrl);
          setLoading(false);
        }
      } catch (err) {
        if (active) {
          console.error('Error loading authenticated image:', err);
          setError(true);
          setLoading(false);
        }
      }
    }

    loadImage();

    return () => {
      active = false;
      if (createdUrl) {
        URL.revokeObjectURL(createdUrl);
      }
    };
  }, [src]);

  return (
    <>
      <div
        style={{
          width: '100%',
          height: '100%',
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...style,
        }}
        className={className}
      >
        {loading && (
          <div
            style={{
              width: '100%',
              height: '100%',
              minHeight: '80px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f1f5f9',
              color: '#94a3b8',
              fontSize: '0.75rem',
              fontWeight: 500,
            }}
          >
            Loading image...
          </div>
        )}
        {error && (
          <div
            style={{
              width: '100%',
              height: '100%',
              minHeight: '80px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: '#f8fafc',
              color: '#94a3b8',
              padding: '0.5rem',
              textAlign: 'center',
              fontSize: '0.75rem',
              gap: '0.25rem',
            }}
          >
            <svg
              style={{ width: '1.75rem', height: '1.75rem', color: '#94a3b8', marginBottom: '0.25rem' }}
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={1.5}
                d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
            <span>Unable to preview photo</span>
          </div>
        )}
        {!loading && !error && blobUrl && (
          <img
            src={blobUrl}
            alt={alt}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              cursor: showPreviewOnClick ? 'pointer' : 'default',
              ...thumbnailStyle,
            }}
            className={thumbnailClassName}
            onClick={() => {
              if (showPreviewOnClick) {
                setShowModal(true);
              }
            }}
          />
        )}
      </div>

      {showModal && blobUrl && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.75)',
            padding: '1rem',
            backdropFilter: 'blur(4px)',
          }}
          onClick={() => setShowModal(false)}
        >
          <div
            style={{
              position: 'relative',
              maxHeight: '90vh',
              maxWidth: '90vw',
              overflow: 'hidden',
              borderRadius: '12px',
              backgroundColor: '#ffffff',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              padding: '0.75rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '0.75rem',
                right: '0.75rem',
                zIndex: 10,
                borderRadius: '9999px',
                backgroundColor: 'rgba(0, 0, 0, 0.6)',
                border: 'none',
                padding: '0.5rem',
                color: '#ffffff',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
              aria-label="Close preview"
            >
              <svg style={{ width: '1.25rem', height: '1.25rem' }} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img
              src={blobUrl}
              alt={alt}
              style={{
                maxHeight: '75vh',
                maxWidth: '85vw',
                objectFit: 'contain',
                borderRadius: '8px',
                display: 'block',
              }}
            />
            <div
              style={{
                marginTop: '0.5rem',
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0 0.25rem',
                fontSize: '0.75rem',
                color: '#64748b',
                gap: '1rem',
              }}
            >
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={alt}>
                {alt}
              </span>
              <div style={{ display: 'flex', gap: '0.75rem', flexShrink: 0 }}>
                <a
                  href={blobUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    color: '#2563eb',
                    textDecoration: 'none',
                    fontWeight: 500,
                  }}
                >
                  Open in New Tab ↗
                </a>
                <a
                  href={blobUrl}
                  download={alt || 'attachment'}
                  style={{
                    color: '#2563eb',
                    textDecoration: 'none',
                    fontWeight: 600,
                  }}
                >
                  Download ⤓
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
