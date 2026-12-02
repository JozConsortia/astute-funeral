import { Link } from 'react-router-dom';
import { ErrorPage } from '../components/ErrorPage';

/** An /admin/... address that doesn't exist (an old bookmark or a typo). */
export function AdminNotFound() {
  return (
    <ErrorPage
      admin
      code="404"
      title="This dashboard page doesn't exist"
      message={<p>The link may be out of date. Use the menu, or go back to the overview.</p>}
      actions={
        <>
          <Link className="btn btn--gold" to="/admin">Back to overview</Link>
          <Link className="btn btn--outline" to="/admin/applications">Applications</Link>
        </>
      }
    />
  );
}
