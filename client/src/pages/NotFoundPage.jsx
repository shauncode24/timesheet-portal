import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';

export default function NotFoundPage() {
  return (
    <section>
      <PageHeader title="Page not found" />
      <Link to="/" className="text-accent underline">
        Go to the dashboard
      </Link>
    </section>
  );
}
