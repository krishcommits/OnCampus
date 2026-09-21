import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: ['/', '/contact'],
      disallow: [
        '/admin/',
        '/dashboard/',
        '/reports/',
        '/alerts/',
        '/analytics/',
        '/settings/',
        '/profile/',
        '/notices/',
        '/explore/',
        '/auth/',
        '/change-password/',
        '/login',
        '/signup',
        '/register',
        '/forgot-password',
        '/reset-password',
        '/verify-email',
        '/verify-student-email',
        '/showcase',
      ],
    },
    sitemap: 'https://www.on-campus.me/sitemap.xml',
  };
}
