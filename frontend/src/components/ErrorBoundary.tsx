import { Component, type ErrorInfo, type ReactNode } from 'react';
import { site } from '../config/site';
import { ErrorPage } from './ErrorPage';

/**
 * If a page crashes (or a part of the site fails to download after an update), show the phone numbers
 * and a reload button instead of a blank white screen. Kept free of the router so it works even if that fails.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Page crashed:', error, info.componentStack);
    document.title = `Something went wrong | ${site.name}`;
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorPage
        standalone
        code="Sorry"
        title="Something went wrong on this page"
        message={
          <p>
            It wasn&rsquo;t anything you did. Reloading the page usually fixes it. If it keeps happening, call our office
            on <a href={site.officeLink}>{site.office}</a> and we&rsquo;ll help you over the phone.
          </p>
        }
        actions={
          <>
            <button className="btn btn--gold btn--lg" type="button" onClick={() => window.location.reload()}>Reload page</button>
            <a className="btn btn--outline btn--lg" href="/">Go to home page</a>
          </>
        }
      />
    );
  }
}
