import type { ReactNode } from 'react';
import { site } from '../config/site';
import { Icon } from './Icon';

interface ErrorPageProps {
  /** Big number or word at the top, e.g. "404". */
  code: string;
  title: string;
  message: ReactNode;
  /** Main buttons. Plain links, not router links: the crash screen has no router around it. */
  actions: ReactNode;
  /** Full screen with its own black logo bar (crash screen), instead of sitting inside the site layout. */
  standalone?: boolean;
  /** Inside the admin dashboard: no emergency box or public links. */
  admin?: boolean;
}

const QUICK_LINKS = [
  { href: '/get-covered', label: 'Funeral plans' },
  { href: '/apply', label: 'Apply online' },
  { href: '/contact', label: 'Contact us' },
];

/**
 * One look for every error: page not found (public and admin), a page that crashed, and (as static copies in
 * public/error/) server errors. Public versions always show the 24/7 number, so nobody in need is stuck.
 */
export function ErrorPage({ code, title, message, actions, standalone, admin }: ErrorPageProps) {
  const body = (
    <section className={`error-page${admin ? ' error-page--admin' : ''}`}>
      <div className="error-page__inner">
        <div className="error-page__mark" aria-hidden="true">
          <span />
          <img src="/img/emblem.png" alt="" width={400} height={190} />
          <span />
        </div>
        <p className={`error-page__code${/^\d+$/.test(code) ? '' : ' error-page__code--word'}`} aria-hidden="true">{code}</p>
        {/* Inside the dashboard the top bar already holds the page's h1. */}
        {admin ? <h2 className="error-page__title">{title}</h2> : <h1 className="error-page__title">{title}</h1>}
        <div className="error-page__message">{message}</div>
        <div className="error-page__actions">{actions}</div>

        {!admin && (
          <>
            <nav className="error-page__links" aria-label="Helpful pages">
              {QUICK_LINKS.map((l) => <a key={l.href} href={l.href}>{l.label}</a>)}
            </nav>
            <aside className="error-page__urgent">
              <div>
                <strong>Someone has passed away?</strong>
                <span>We are here 24 hours a day, every day.</span>
              </div>
              <a className="btn btn--gold" href={site.emergencyLink}>
                <Icon name="phone" /> Call {site.emergency}
              </a>
            </aside>
          </>
        )}
      </div>
    </section>
  );

  if (!standalone) return body;
  return (
    <div className="error-shell">
      <header className="error-shell__bar">
        <a href="/" aria-label={`${site.name} home`}>
          <img src="/img/logo.png" alt={`${site.name} - ${site.tagline}`} width={749} height={646} />
        </a>
      </header>
      <main>{body}</main>
    </div>
  );
}
