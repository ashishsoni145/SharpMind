'use client';

import React from 'react';
import styles from './interactions.module.css';

export type MorphPhase = 'idle' | 'loading' | 'success';

interface ProgressActionButtonProps {
  children: React.ReactNode;
  phase: MorphPhase;
  type?: 'button' | 'submit';
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  loadingLabel?: string;
  successLabel?: string;
}

/**
 * Tactile push-down button that smoothly morphs into a circular progress
 * indicator, snaps to a checkmark on success, then returns to button form.
 */
export function ProgressActionButton({
  children,
  phase,
  type = 'button',
  disabled = false,
  onClick,
  className = '',
  loadingLabel = 'Working…',
  successLabel = 'Done',
}: ProgressActionButtonProps) {
  const isBusy = phase === 'loading' || phase === 'success';
  return (
    <button
      type={type}
      disabled={disabled || isBusy}
      onClick={onClick}
      data-phase={phase}
      aria-busy={phase === 'loading'}
      aria-label={
        phase === 'loading' ? loadingLabel : phase === 'success' ? successLabel : undefined
      }
      className={`${styles.morphBtn} ${className}`}
    >
      {phase === 'loading' && <span className={styles.morphSpinner} aria-hidden="true" />}
      {phase === 'success' && <span className={styles.morphCheck} aria-hidden="true">✓</span>}
      {phase === 'idle' && children}
    </button>
  );
}
