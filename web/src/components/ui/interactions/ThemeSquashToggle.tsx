'use client';

import React, { useState } from 'react';
import { useTheme } from '@/lib/theme/theme-context';
import styles from './interactions.module.css';

interface ThemeSquashToggleProps {
  className?: string;
}

export function ThemeSquashToggle({ className = '' }: ThemeSquashToggleProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const [squashing, setSquashing] = useState(false);

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const origin = {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };

    setSquashing(false);
    // Restart squash animation smoothly on rapid taps
    window.requestAnimationFrame(() => {
      setSquashing(true);
      window.setTimeout(() => setSquashing(false), 400);
    });

    toggleTheme(origin);
  };

  const isLight = resolvedTheme === 'light';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isLight}
      aria-label={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      title={isLight ? 'Switch to dark mode' : 'Switch to light mode'}
      data-mode={resolvedTheme}
      data-squashing={squashing}
      onClick={handleClick}
      className={`${styles.squashToggle} ${className}`}
    >
      <span className={styles.squashTrackIcons} aria-hidden="true">
        <span>☾</span>
        <span>☀</span>
      </span>
      <span className={styles.squashThumb} aria-hidden="true">
        {isLight ? '☀' : '☾'}
      </span>
    </button>
  );
}
