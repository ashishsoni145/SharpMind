'use client';

import React from 'react';
import { WorkspacePlaceholder } from '@/components/workspace/WorkspacePlaceholder';
import { Button } from '@/components/ui/Button';

export default function UpgradePage() {
  return (
      <WorkspacePlaceholder
        title="SharpMind Pro Academic Plan"
        subtitle="Supercharge your preparation with full-length NTA-style mocks, adaptive analytics, and multi-model reasoning."
        icon="⭐"
        statusBadge="Tier Evaluation Mode"
        phaseBadge="Account Tier & Quotas"
        notice="During Phase 01 beta, all enrolled students have unrestricted evaluation access to core learning and diagnostic modules."
        primaryActionLabel="Continue Free Beta Access"
        primaryActionHref="/app"
        features={[
          {
            icon: '📝',
            title: 'Adaptive Full-Length Mock Exams',
            description: 'NTA-compliant JEE Main and NEET simulation environments with All-India Rank percentile projections.',
          },
          {
            icon: '👨‍👩‍👧',
            title: 'Parent & Mentor Transparency Portal',
            description: 'Dedicated portal enabling guardians and mentors to review verified diagnostic reports and study consistency.',
          },
        ]}
      />
  );
}
