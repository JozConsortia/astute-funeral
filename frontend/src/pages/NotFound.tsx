import { useLocation } from 'react-router-dom';
import { ErrorPage } from '../components/ErrorPage';
import { Seo } from '../components/Seo';
import { site } from '../config/site';

export function NotFound() {
  const { pathname } = useLocation();
  return (
    <>
      <Seo title={`Page not found | ${site.name}`} description="The page you are looking for could not be found." path={pathname} noindex />
      <ErrorPage
        code="404"
        title="We couldn't find that page"
        message={<p>The page may have moved, or the address may have a small typing mistake. Let us help you find your way.</p>}
        actions={<a className="btn btn--gold btn--lg" href="/">Back to home</a>}
      />
    </>
  );
}
