'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { WorkspaceLoadingSkeleton } from '@/components/workspace/WorkspaceLoadingSkeleton';
import { useAuth } from '@/lib/auth/auth-context';

export default function HomePage() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading) {
      router.replace(isAuthenticated ? '/app' : '/login');
    }
  }, [isAuthenticated, isLoading, router]);

  return <WorkspaceLoadingSkeleton label="Opening SharpMind..." />;
}
