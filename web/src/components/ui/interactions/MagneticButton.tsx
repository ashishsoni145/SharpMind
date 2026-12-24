'use client';

import React, { useEffect, useRef, useState } from 'react';
import styles from './interactions.module.css';

interface MagneticButtonProps {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}

/**
 * Adds subtle cursor-tracking magnetic drift around a primary CTA
 * without altering the button's own push-down (:active) press animation.
 */
export function MagneticButton({ children, strength = 0.2, className = '' }: MagneticButtonProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const finePointer = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    setEnabled(finePointer && !reduced);
  }, []);

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * strength;
    const clamp = (v: number) => Math.max(-7, Math.min(7, v));
    setActive(true);
    setOffset({ x: clamp(dx), y: clamp(dy) });
  };

  const handleLeave = () => {
    setActive(false);
    setOffset({ x: 0, y: 0 });
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      className={`${styles.magneticWrap} ${active ? styles.magneticWrapActive : ''} ${className}`}
      style={{
        transform: enabled ? `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)` : undefined,
      }}
    >
      {children}
    </div>
  );
}
