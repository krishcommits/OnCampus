import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Contact & Support',
  description: 'Get in touch with OnCampus platform support and campus facility operations.',
  alternates: {
    canonical: 'https://www.on-campus.me/contact',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://www.on-campus.me/contact',
    siteName: 'OnCampus',
    title: 'Contact & Support | OnCampus',
    description: 'Get in touch with OnCampus platform support and campus facility operations.',
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
