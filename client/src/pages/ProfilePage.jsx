import { Link } from 'react-router';
import PageHeader from '../components/PageHeader.jsx';
import { useAuth } from '../hooks/useAuth.js';

const FIELDS = [
  ['Name', 'name'],
  ['Employee code', 'employeeCode'],
  ['Email', 'email'],
  ['Role', 'role'],
  ['Designation', 'designation'],
  ['Department', 'department'],
  ['Join date', 'joinDate'],
];

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <section className="max-w-md">
      <PageHeader title="My profile" />
      <div className="card">
      <dl className="mb-4 space-y-2 text-sm">
        {FIELDS.map(([label, key]) => (
          <div key={key} className="flex justify-between gap-4">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="min-w-0 break-words text-right">{user[key] || '—'}</dd>
          </div>
        ))}
      </dl>
      <Link to="/change-password" className="text-accent underline">
        Change password
      </Link>
      </div>
    </section>
  );
}
