'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth/auth-context';
import { useProtectedRoute } from '@/lib/auth/use-protected-route';
import { studentProfileAdapter } from '@/lib/adapters/student';
import type { StudentProfile } from '@/lib/types/onboarding';
import { getApiClient } from '@/lib/api';
import { readCookieConsent } from '@/lib/cookie-consent';
import { useToast } from '@/components/ui/Toast';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';
import { CommandPalette } from './CommandPalette';
import { NotificationsDrawer } from './NotificationsDrawer';
import { WorkspaceLoadingSkeleton } from './WorkspaceLoadingSkeleton';
import styles from './WorkspaceShell.module.css';

interface WorkspaceShellProps {
  children: React.ReactNode;
}

export function WorkspaceShell({ children }: WorkspaceShellProps) {
  const { user, isLoading, isAuthenticated, adapterName } = useAuth();
  const router = useRouter();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<StudentProfile | null>(null);
  const [profileSetupState, setProfileSetupState] = useState<'checking' | 'ready' | 'failed'>('checking');
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const checkedUserIdRef = useRef<string | null>(null);
  const warnedUnverifiedUserRef = useRef<string | null>(null);

  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  const userEmail = user?.email ?? '';
  const isEmailVerified = Boolean(user?.isEmailVerified);

  // Enforce authentication on all workspace views
  useProtectedRoute({ requireAuth: true });

  // Enforce the one-time required student profile step once per authenticated user.
  // Never re-enter 'checking' on tab switches or token refreshes for the same user.
  useEffect(() => {
    if (isLoading || !isAuthenticated || !userId) {
      if (!isLoading && !isAuthenticated) {
        checkedUserIdRef.current = null;
        warnedUnverifiedUserRef.current = null;
      }
      return;
    }

    if (userRole !== 'student') {
      checkedUserIdRef.current = userId;
      setProfileSetupState('ready');
      return;
    }

    if (checkedUserIdRef.current === userId) {
      return;
    }

    let active = true;
    setProfileSetupState('checking');

    const checkProfileSetup = async () => {
      try {
        let isComplete = false;
        if (adapterName === 'LocalAuthAdapter') {
          const localProfile = await studentProfileAdapter.getProfile(userId);
          isComplete = Boolean(localProfile?.onboardingStatus.isCompleted);
        } else {
          const studentProfile = (await getApiClient().users.getStudentProfile()) as
            | { profileSetupCompleted?: boolean }
            | null;
          isComplete = Boolean(studentProfile?.profileSetupCompleted);
        }

        if (!active) return;
        if (isComplete) {
          checkedUserIdRef.current = userId;
          setProfileSetupState('ready');
        } else {
          router.replace('/complete-profile');
        }
      } catch {
        if (active) {
          setProfileSetupState('failed');
          showToast('We could not confirm your profile setup. Please complete the required setup to continue.', 'error', {
            label: 'Complete profile',
            onClick: () => router.push('/complete-profile'),
          });
        }
      }
    };

    void checkProfileSetup();
    return () => {
      active = false;
    };
  }, [adapterName, isAuthenticated, isLoading, router, showToast, userId, userRole]);

  useEffect(() => {
    if (isLoading || !userId) return;
    if (isEmailVerified) {
      warnedUnverifiedUserRef.current = null;
      return;
    }
    if (userRole === 'student' && userEmail && warnedUnverifiedUserRef.current !== userId) {
      warnedUnverifiedUserRef.current = userId;
      showToast(`Please verify ${userEmail} to unlock all study features.`, 'warning', {
        label: 'Verify email',
        onClick: () => router.push(`/verify-email?email=${encodeURIComponent(userEmail)}`),
      });
    }
  }, [isEmailVerified, isLoading, router, showToast, userEmail, userId, userRole]);

  // Restore sidebar collapse preference from storage (when functional cookies are not denied)
  useEffect(() => {
    try {
      const consent = readCookieConsent();
      if (consent?.functional === false) return;
      const saved = localStorage.getItem('sharpmind_sidebar_collapsed');
      if (saved !== null) {
        setIsCollapsed(saved === 'true');
      }
    } catch {
      // Ignore
    }
  }, []);

  // Fetch student profile for academic context
  useEffect(() => {
    if (user?.id) {
      studentProfileAdapter.getProfile(user.id).then((p) => setProfile(p));
    }
  }, [user?.id]);

  // Global Cmd+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      try {
        const consent = readCookieConsent();
        if (consent?.functional !== false) {
          localStorage.setItem('sharpmind_sidebar_collapsed', String(next));
        }
      } catch {
        // Ignore
      }
      return next;
    });
  };

  if (isLoading || !isAuthenticated || !user) {
    return <WorkspaceLoadingSkeleton label="Restoring SharpMind workspace..." />;
  }

  if (profileSetupState === 'checking') {
    return <WorkspaceLoadingSkeleton label="Checking your profile setup..." />;
  }

  if (profileSetupState === 'failed') {
    return (
      <div className={styles.loadingScreen}>
        <Link href="/complete-profile">Continue to profile setup</Link>
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <Sidebar
        isCollapsed={isCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      <div className={`${styles.mainColumn} ${isCollapsed ? styles.collapsed : ''}`}>
        <TopBar
          profile={profile}
          onOpenSearch={() => setIsSearchOpen(true)}
          onOpenNotifications={() => setIsNotificationsOpen(true)}
          onToggleMobileMenu={() => setIsMobileOpen((prev) => !prev)}
          isCollapsed={isCollapsed}
          isMobileOpen={isMobileOpen}
          onToggleCollapse={handleToggleCollapse}
        />

        <main id="workspace-content" className={styles.contentWrapper}>
          {children}
        </main>
      </div>

      <CommandPalette isOpen={isSearchOpen} onClose={() => setIsSearchOpen(false)} />
      <NotificationsDrawer
        isOpen={isNotificationsOpen}
        onClose={() => setIsNotificationsOpen(false)}
      />
    </div>
  );
}
