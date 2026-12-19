'use client';

import React from 'react';
import { useCookieConsent } from './CookieConsentProvider';
import styles from './CookieConsent.module.css';

export function CookiePolicyControls() {
  const { consent, openPreferences } = useCookieConsent();

  const updatedLabel = consent?.updatedAt
    ? new Date(consent.updatedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Not yet selected';

  return (
    <div className={styles.policyPanel}>
      <div className={styles.policyPanelHeader}>
        <h3 className={styles.policyPanelTitle}>Your current cookie preferences</h3>
        <button type="button" className={styles.btnPrimary} style={{ flex: '0 0 auto' }} onClick={openPreferences}>
          Manage cookie preferences
        </button>
      </div>
      <div className={styles.policyStatusGrid}>
        <div className={styles.policyStatusItem}>
          <span className={styles.policyStatusLabel}>Strictly necessary</span>
          <span className={styles.policyStatusValue}>Always active</span>
        </div>
        <div className={styles.policyStatusItem}>
          <span className={styles.policyStatusLabel}>Functional</span>
          <span className={styles.policyStatusValue}>
            {consent ? (consent.functional ? 'Allowed' : 'Rejected') : 'Pending choice'}
          </span>
        </div>
        <div className={styles.policyStatusItem}>
          <span className={styles.policyStatusLabel}>Analytics</span>
          <span className={styles.policyStatusValue}>
            {consent ? (consent.analytics ? 'Allowed' : 'Rejected') : 'Pending choice'}
          </span>
        </div>
        <div className={styles.policyStatusItem}>
          <span className={styles.policyStatusLabel}>Last updated</span>
          <span className={styles.policyStatusValue}>{updatedLabel}</span>
        </div>
      </div>
    </div>
  );
}
