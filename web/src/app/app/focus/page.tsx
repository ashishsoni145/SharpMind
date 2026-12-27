'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FocusSuite } from '@/components/focus/FocusSuite';

/**
 * Focus (Regain-style suite) is intentionally available ONLY in the
 * SharpMind Desktop app (Electron) and the Expo Mobile app — NOT in the web browser.
 */
export default function FocusPage() {
  const router = useRouter();
  const [allowed, setAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    const isDesktop = typeof window !== 'undefined' && Boolean(window.sharpMindDesktop);
    if (!isDesktop) {
      router.replace('/app');
      return;
    }
    setAllowed(true);
  }, [router]);

  if (!allowed) return null;
  return <FocusSuite />;
}
