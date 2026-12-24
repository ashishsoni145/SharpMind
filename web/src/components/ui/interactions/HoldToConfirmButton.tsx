'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import styles from './interactions.module.css';

interface HoldToConfirmButtonProps {
  children: React.ReactNode;
  onConfirm: () => void;
  durationMs?: number;
  className?: string;
  danger?: boolean;
  hint?: string;
  role?: string;
  disabled?: boolean;
}

export function HoldToConfirmButton({
  children,
  onConfirm,
  durationMs = 800,
  className = '',
  danger = true,
  hint = 'Hold',
  role,
  disabled = false,
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const rafRef = useRef<number | null>(null);
  const startRef = useRef<number>(0);
  const firedRef = useRef(false);

  const stop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setHolding(false);
    setProgress(0);
  }, []);

  useEffect(() => stop, [stop]);

  const startHold = () => {
    if (disabled || holding) return;
    firedRef.current = false;
    setHolding(true);
    startRef.current = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startRef.current;
      const pct = Math.min(1, elapsed / durationMs);
      setProgress(pct);
      if (pct >= 1) {
        if (!firedRef.current) {
          firedRef.current = true;
          stop();
          onConfirm();
        }
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  };

  return (
    <button
      type="button"
      role={role}
      disabled={disabled}
      className={`${styles.holdBtn} ${danger ? styles.holdBtnDanger : ''} ${className}`}
      onPointerDown={startHold}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stop();
      }}
      aria-label={typeof children === 'string' ? `${children} (hold to confirm)` : undefined}
    >
      <span
        className={styles.holdFill}
        style={{ transform: `scaleX(${progress.toFixed(3)})` }}
        aria-hidden="true"
      />
      <span className={styles.holdLabel}>{children}</span>
      <span className={styles.holdHint} aria-hidden="true">
        {holding ? `${Math.round(progress * 100)}%` : hint}
      </span>
    </button>
  );
}
