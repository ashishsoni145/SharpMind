'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Icon, type IconName } from '@/components/ui/Icon';
import { openCookiePreferences } from '@/lib/cookie-consent';
import styles from './Sidebar.module.css';

interface NavItem {
  id: string;
  label: string;
  href: string;
  icon: IconName;
  badge?: string;
}

interface NavGroup {
  id: string;
  title: string;
  items: NavItem[];
}

const NAVIGATION_GROUPS: NavGroup[] = [
  {
    id: 'learn',
    title: 'Learning Engine',
    items: [
      { id: 'home', label: 'Home', href: '/app', icon: 'dashboard' },
      { id: 'classroom', label: 'Classroom', href: '/app/classroom', icon: 'classroom' },
      { id: 'library', label: 'Curriculum Library', href: '/app/library', icon: 'library' },
    ],
  },
];

interface SidebarProps {
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({ isCollapsed, onToggleCollapse, isMobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();
  const [isDesktopApp, setIsDesktopApp] = React.useState(false);

  React.useEffect(() => {
    setIsDesktopApp(typeof window !== 'undefined' && Boolean(window.sharpMindDesktop));
  }, []);

  const groups = React.useMemo(
    () =>
      NAVIGATION_GROUPS.map((g) =>
        g.id === 'learn' && isDesktopApp
          ? {
              ...g,
              items: [
                ...g.items,
                { id: 'focus', label: 'Focus', href: '/app/focus', icon: 'target' as IconName },
              ],
            }
          : g
      ),
    [isDesktopApp]
  );

  return (
    <>
      {isMobileOpen && (
        <div className={styles.mobileBackdrop} onClick={onCloseMobile} aria-hidden="true" />
      )}

      <aside
        className={`${styles.sidebar} ${isCollapsed ? styles.collapsed : ''} ${
          isMobileOpen ? styles.mobileOpen : ''
        }`}
        aria-label="Workspace Navigation"
      >
        <div className={styles.brandHeader}>
          <Link href="/app" className={styles.brandLink} onClick={onCloseMobile}>
            <div className={styles.brandEmblem} aria-hidden="true">
              S
            </div>
            {!isCollapsed && <span className={styles.brandName}>SharpMind</span>}
          </Link>
        </div>

        <nav className={styles.navContainer}>
          {groups.map((group) => (
            <div key={group.id} className={styles.navGroup}>
              <div className={styles.groupLabel}>{group.title}</div>
              {group.items.map((item) => {
                const isActive =
                  item.href === '/app' ? pathname === '/app' : pathname?.startsWith(item.href);

                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`${styles.navItem} ${isActive ? styles.active : ''}`}
                    onClick={onCloseMobile}
                    title={isCollapsed ? item.label : undefined}
                  >
                    <span className={styles.navIcon} aria-hidden="true">
                      <Icon name={item.icon} size="sm" />
                    </span>
                    <span className={styles.navLabel}>{item.label}</span>
                    {item.badge && <span className={styles.badge}>{item.badge}</span>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className={styles.footerSection}>
          <Link
            href="/app/upgrade"
            className={`${styles.navItem} ${pathname === '/app/upgrade' ? styles.active : ''}`}
            onClick={onCloseMobile}
            title={isCollapsed ? 'Upgrade Pro' : undefined}
          >
            <span className={styles.navIcon} aria-hidden="true">
              <Icon name="upgrade" size="sm" />
            </span>
            <span className={styles.navLabel}>SharpMind Pro</span>
            <span className={styles.badge}>Upgrade</span>
          </Link>

          <Link
            href="/app/profile"
            className={`${styles.navItem} ${pathname === '/app/profile' ? styles.active : ''}`}
            onClick={onCloseMobile}
            title={isCollapsed ? 'Profile' : undefined}
          >
            <span className={styles.navIcon} aria-hidden="true">
              <Icon name="user" size="sm" />
            </span>
            <span className={styles.navLabel}>Profile</span>
          </Link>

          <button
            type="button"
            className={styles.navItem}
            onClick={() => {
              onCloseMobile();
              openCookiePreferences();
            }}
            title={isCollapsed ? 'Cookie Preferences' : undefined}
            style={{ width: '100%', background: 'transparent', border: 0, textAlign: 'left', font: 'inherit', cursor: 'pointer' }}
          >
            <span className={styles.navIcon} aria-hidden="true">
              <Icon name="lock" size="sm" />
            </span>
            <span className={styles.navLabel}>Cookie Preferences</span>
          </button>
        </div>
      </aside>
    </>
  );
}
