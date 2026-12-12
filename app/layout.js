import './globals.css';
import { getSettings } from '@/lib/settings';
import { nowIn } from '@/lib/time';
import { isNight } from '@/lib/night';

export const metadata = {
  title: { default: 'Mochi', template: '%s · Mochi' },
  robots: { index: false, follow: false },
  manifest: '/manifest.webmanifest',
  icons: { icon: '/icons/icon-192.png', apple: '/icons/apple-touch-icon.png' },
  appleWebApp: { capable: true, title: 'Mochi', statusBarStyle: 'default' },
};

/** Night or day, in her owner's time zone. Before setup (no database yet) it is day. */
async function night() {
  try {
    const s = await getSettings();
    return isNight(nowIn(s.timezone));
  } catch {
    return false;
  }
}

export async function generateViewport() {
  return { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: (await night()) ? '#121A33' : '#f4f2ee' };
}

// The page is dark from the very first paint at night, so there is no white flash between screens.
export default async function RootLayout({ children }) {
  return (
    <html lang="en" className={(await night()) ? 'night' : undefined}>
      <body>{children}</body>
    </html>
  );
}
