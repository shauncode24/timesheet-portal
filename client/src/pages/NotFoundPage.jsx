import { Link } from 'react-router';

export default function NotFoundPage() {
  return (
    <section>
      <h1 className="mb-2 text-lg font-semibold">Page not found</h1>
      <Link to="/" className="text-accent underline">
        Go to the dashboard
      </Link>
    </section>
  );
}
