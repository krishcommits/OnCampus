import type { Metadata } from 'next';
import { LandingPageContent } from '../components/landing/landing-page-content';

export const metadata: Metadata = {
  title: 'OnCampus — Campus Issue Resolution Platform',
  description:
    'Report, track, and resolve campus infrastructure and hostel issues transparently.',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    title: 'OnCampus — Campus Issue Resolution Platform',
    description:
      'Report, track, and resolve campus infrastructure and hostel issues transparently.',
    url: 'https://www.on-campus.me/',
    siteName: 'OnCampus',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'OnCampus — Campus Issue Resolution Platform',
    description:
      'Report, track, and resolve campus infrastructure and hostel issues transparently.',
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': 'https://www.on-campus.me/#website',
      url: 'https://www.on-campus.me/',
      name: 'OnCampus',
      description:
        'A transparent campus issue reporting and resolution platform for students and campus administration.',
      publisher: {
        '@id': 'https://www.on-campus.me/#organization',
      },
      inLanguage: 'en',
    },
    {
      '@type': 'Organization',
      '@id': 'https://www.on-campus.me/#organization',
      name: 'OnCampus',
      url: 'https://www.on-campus.me/',
      logo: 'https://www.on-campus.me/favicon.ico',
      description: 'Student issue reporting and campus management platform.',
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <LandingPageContent />
    </>
  );
}
