import type { Metadata } from 'next';
import { CookiePolicyControls } from '@/components/cookies/CookiePolicyControls';
import styles from '@/components/cookies/CookieConsent.module.css';

export const metadata: Metadata = {
  title: 'Cookie Policy',
  description: 'SharpMind cookie policy — what cookies and browser storage we use, why, and how to manage your consent.',
};

export default function CookiesPage() {
  return (
    <section className="section">
      <div className="container container--md">
        <article className="prose">
          <h1>Cookie Policy</h1>
          <p className="last-updated">Last updated: December 2026</p>

          <p>
            This Cookie Policy explains how SharpMind uses cookies and similar browser storage
            technologies (such as <code>localStorage</code>) across{' '}
            <strong>sharpmind.live</strong> and <strong>app.sharpmind.live</strong> to keep your
            account secure, remember your preferences, and improve our platform.
          </p>

          <CookiePolicyControls />

          <h2>1. What Are Cookies and Browser Storage?</h2>
          <p>
            Cookies are small text files stored on your device by your browser when you visit a
            website. Similar technologies such as <code>localStorage</code> store key-value data
            locally inside your browser so your app feels fast and keeps your preferences across
            visits without sending unnecessary data to our servers on every request.
          </p>

          <h2>2. Categories We Use</h2>

          <h3>Strictly Necessary (Always Active)</h3>
          <p>
            These are required for SharpMind to operate securely. They handle authentication,
            session protection, CSRF safeguards, and saving your cookie consent decision. They
            cannot be disabled through our preferences popup.
          </p>

          <h3>Functional Preferences (Optional)</h3>
          <p>
            These remember interface choices you make inside SharpMind—such as your dark/light
            theme and sidebar layout—so you do not have to reconfigure them on every visit.
          </p>

          <h3>Privacy-Respecting Analytics (Optional — Off by Default)</h3>
          <p>
            With your explicit opt-in, these help us understand aggregate usage patterns and
            performance metrics so we can fix errors and improve learning workflows. SharpMind
            does <strong>not</strong> sell student data or use cross-site advertising trackers.
          </p>

          <h2>3. Cookie &amp; Storage Inventory</h2>
          <div className={styles.tableWrap}>
            <table className={styles.cookieTable}>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Category</th>
                  <th>Purpose</th>
                  <th>Duration</th>
                  <th>Type</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><code>sharpmind_cookie_consent</code></td>
                  <td>Necessary</td>
                  <td>Stores your cookie consent choices and policy version.</td>
                  <td>1 year</td>
                  <td>First-party cookie + localStorage</td>
                </tr>
                <tr>
                  <td><code>sb-*-auth-token</code></td>
                  <td>Necessary</td>
                  <td>Keeps you securely signed in via Supabase Auth (uses OS safeStorage on desktop).</td>
                  <td>Session / refresh token</td>
                  <td>Browser storage</td>
                </tr>
                <tr>
                  <td><code>sharpmind_theme_v1</code> / <code>theme</code></td>
                  <td>Functional</td>
                  <td>Remembers your dark, light, or system theme preference.</td>
                  <td>Persistent until cleared</td>
                  <td>localStorage</td>
                </tr>
                <tr>
                  <td><code>sharpmind_sidebar_collapsed</code></td>
                  <td>Functional</td>
                  <td>Remembers whether the workspace sidebar is expanded or collapsed.</td>
                  <td>Persistent until cleared</td>
                  <td>localStorage</td>
                </tr>
              </tbody>
            </table>
          </div>

          <h2>4. Third-Party Infrastructure</h2>
          <p>
            We keep third-party services minimal and focused on operating SharpMind securely:
          </p>
          <ul>
            <li><strong>Supabase:</strong> Authentication, database, and private file storage.</li>
            <li><strong>Vercel:</strong> Hosting, CDN delivery, and edge routing.</li>
            <li><strong>Resend:</strong> Transactional emails (verification and account notices only).</li>
          </ul>

          <h2>5. Managing or Withdrawing Your Consent</h2>
          <p>
            You can update or withdraw your optional cookie consent at any time using the{' '}
            <strong>Manage cookie preferences</strong> button at the top of this page or the{' '}
            <strong>Cookie Preferences</strong> link in the footer. Turning off functional storage
            prevents SharpMind from saving future theme or layout preferences locally.
          </p>
          <p>
            You can also control or delete cookies directly in your browser settings:
          </p>
          <ul>
            <li><strong>Chrome:</strong> Settings → Privacy and Security → Cookies and site data</li>
            <li><strong>Firefox:</strong> Settings → Privacy &amp; Security → Cookies and Site Data</li>
            <li><strong>Safari:</strong> Settings → Privacy → Manage Website Data</li>
            <li><strong>Edge:</strong> Settings → Cookies and site permissions</li>
          </ul>

          <h2>6. Updates to This Policy</h2>
          <p>
            If we add new cookies or materially change how we use existing storage, we will update
            the version number, refresh the &ldquo;Last updated&rdquo; date above, and prompt you
            to confirm your preferences again.
          </p>

          <h2>7. Contact</h2>
          <p>
            For questions about cookies or privacy, contact us at{' '}
            <a href="mailto:privacy@sharpmind.live">privacy@sharpmind.live</a>.
          </p>
        </article>
      </div>
    </section>
  );
}
