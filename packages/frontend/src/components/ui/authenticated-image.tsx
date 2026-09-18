'use client';

import React, { useState, useEffect } from 'react';
import { getClientAuthHeaders } from '../../lib/api-client';

interface AuthenticatedImageProps {
  src: string;
  alt: string;
  className?: string;
  thumbnailClassName?: string;
  showPreviewOnClick?: boolean;
}

export const AuthenticatedImage: React.FC<AuthenticatedImageProps> = ({
  src,
  alt,
  className = '',
  thumbnailClassName = '',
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
      <div className={`relative overflow-hidden rounded-lg ${className}`}>
        {loading && (
          <div className="flex h-32 w-full items-center justify-center bg-gray-100 dark:bg-gray-800 animate-pulse text-gray-400 text-xs">
            Loading image...
          </div>
        )}
        {error && (
          <div className="flex h-32 w-full flex-col items-center justify-center bg-gray-100 dark:bg-gray-800 text-gray-500 p-2 text-center text-xs">
            <svg
              className="h-8 w-8 text-gray-400 mb-1"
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
            className={`cursor-pointer transition-transform hover:scale-[1.02] object-cover w-full h-full ${thumbnailClassName}`}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-xl bg-white dark:bg-gray-900 shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowModal(false)}
              className="absolute top-3 right-3 z-10 rounded-full bg-black/60 p-2 text-white hover:bg-black/80 transition-colors"
              aria-label="Close preview"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img
              src={blobUrl}
              alt={alt}
              className="max-h-[80vh] max-w-[85vw] object-contain rounded-lg"
            />
            <p className="mt-2 text-center text-xs text-gray-500 dark:text-gray-400">{alt}</p>
          </div>
        </div>
      )}
    </>
  );
};
