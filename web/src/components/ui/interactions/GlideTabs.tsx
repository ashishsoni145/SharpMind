'use client';

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import styles from './interactions.module.css';

export interface GlideOption<T extends string> {
  id: T;
  label: string;
}

interface GlideTabsProps<T extends string> {
  options: GlideOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  compact?: boolean;
  accentColor?: string;
  activeForeground?: string;
  className?: string;
}

export function GlideTabs<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  compact = false,
  accentColor,
  activeForeground,
  className = '',
}: GlideTabsProps<T>) {
  const groupRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [indicator, setIndicator] = useState({ x: 0, w: 0, ready: false });

  const measure = useCallback(() => {
    const activeEl = btnRefs.current[value];
    if (!activeEl) return;
    setIndicator({
      x: activeEl.offsetLeft,
      w: activeEl.offsetWidth,
      ready: true,
    });
  }, [value]);

  useLayoutEffect(() => {
    measure();
  }, [measure, options]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined' || !groupRef.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(groupRef.current);
    return () => ro.disconnect();
  }, [measure]);

  return (
    <div
      ref={groupRef}
      role="tablist"
      aria-label={ariaLabel}
      className={`${styles.glideGroup} ${compact ? styles.glideCompact : ''} ${className}`}
      style={
        {
          '--glide-accent': accentColor,
          '--glide-active-fg': activeForeground,
        } as React.CSSProperties
      }
    >
      <span
        className={styles.glideIndicator}
        aria-hidden="true"
        style={{
          width: `${indicator.w}px`,
          transform: `translate3d(${indicator.x}px, 0, 0)`,
          opacity: indicator.ready ? 1 : 0,
        }}
      />
      {options.map((opt) => {
        const isActive = opt.id === value;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              btnRefs.current[opt.id] = el;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(opt.id)}
            className={`${styles.glideTab} ${isActive ? styles.glideTabActive : ''}`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
