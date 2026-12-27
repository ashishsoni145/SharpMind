import type { Metadata } from 'next';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Download & Platforms',
  description:
    'Access SharpMind on web, Android, iOS, Windows, and macOS. One account, one Student Model, every device.',
};

const appBase = process.env.NEXT_PUBLIC_APP_URL || 'https://app.sharpmind.live';
const windowsUrl = process.env.NEXT_PUBLIC_WINDOWS_DOWNLOAD_URL || '';
const playStoreUrl = process.env.NEXT_PUBLIC_PLAYSTORE_URL || '';

const platforms = [
  {
    name: 'Web App',
    icon: '🌐',
    status: 'available' as const,
    badge: 'Available Now',
    description: 'Access SharpMind Home, Classroom, Formulas, PYQs, and Library from any browser — no download required.',
    action: 'Open Web App',
    href: `${appBase}/app`,
  },
  {
    name: 'Android (Google Play)',
    icon: '📱',
    status: playStoreUrl ? ('available' as const) : ('coming' as const),
    badge: playStoreUrl ? 'Available Now' : 'Build Pipeline Ready',
    description: 'Native Expo + Kotlin Focus Shield app blocking Instagram Reels, YouTube Shorts, Spotlight & daily-capped apps.',
    action: playStoreUrl ? 'Get on Google Play' : 'Play Store Build Ready',
    href: playStoreUrl || '#',
  },
  {
    name: 'Windows Desktop',
    icon: '💻',
    status: windowsUrl ? ('available' as const) : ('coming' as const),
    badge: windowsUrl ? 'Available Now' : 'Build Pipeline Ready',
    description: 'Electron desktop app with Focus Shield window monitoring, Strict Mode lock, and encrypted session storage.',
    action: windowsUrl ? 'Download for Windows (.exe)' : 'Windows Installer Ready',
    href: windowsUrl || '#',
  },
  {
    name: 'iOS',
    icon: '🍎',
    status: 'coming' as const,
    badge: 'Coming Soon',
    description: 'iPhone and iPad app powered by the same Expo codebase. System-wide blocking requires Apple FamilyControls entitlement.',
    action: 'Coming Soon',
    href: '#',
  },
  {
    name: 'macOS',
    icon: '🖥️',
    status: 'coming' as const,
    badge: 'Planned',
    description: 'Desktop companion for macOS with shared Supabase sync.',
    action: 'Planned',
    href: '#',
  },
];

export default function DownloadPage() {
  return (
    <>
      <section className={`${styles.hero} section`} aria-labelledby="download-heading">
        <div className={styles.heroGlow} aria-hidden="true" />
        <div className="container">
          <SectionHeading
            title="One Brain. Every Device."
            subtitle="Your Student Model syncs seamlessly across all platforms. Start studying on your phone, continue on your laptop, review on your tablet — zero context lost."
            badge="Platforms"
            as="h1"
          />
        </div>
      </section>

      <section className="section" aria-label="Available platforms">
        <div className="container">
          <div className={styles.grid}>
            {platforms.map((platform) => (
              <Card key={platform.name} variant="feature" hover={platform.status === 'available'}>
                <div className={styles.platformHeader}>
                  <span className={styles.platformIcon}>{platform.icon}</span>
                  <Badge variant={platform.status === 'available' ? 'success' : 'coming'}>
                    {platform.badge}
                  </Badge>
                </div>
                <CardTitle>{platform.name}</CardTitle>
                <CardDescription>{platform.description}</CardDescription>
                <div className={styles.platformAction}>
                  {platform.status === 'available' ? (
                    <Button href={platform.href} variant="primary" size="sm">
                      {platform.action}
                    </Button>
                  ) : (
                    <Button variant="ghost" size="sm" disabled>
                      {platform.action}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section className={`${styles.syncSection} section`} aria-labelledby="sync-heading">
        <div className="container">
          <SectionHeading
            title="Seamless Cross-Platform Sync"
            subtitle="Your academic state is canonical — one source of truth that lives in the cloud and syncs instantly to every device."
          />
          <div className={styles.syncFeatures}>
            <div className={styles.syncItem}>
              <h3>⚡ Instant Sync</h3>
              <p>Changes propagate across devices in real-time.</p>
            </div>
            <div className={styles.syncItem}>
              <h3>🔒 Encrypted</h3>
              <p>All data encrypted in transit and at rest.</p>
            </div>
            <div className={styles.syncItem}>
              <h3>📶 Offline Support</h3>
              <p>Study offline — changes sync when you reconnect.</p>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
