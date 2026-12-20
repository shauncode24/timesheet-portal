import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { fetchDashboard } from '../api/dashboard.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';

function StatCard({ label, value, to, children }) {
  return (
    <li>
      <Link to={to} className="card block h-full hover:border-accent">
        <p className="text-sm text-ink-muted">{label}</p>
        <p className="text-2xl font-semibold">{value}</p>
        {children}
      </Link>
    </li>
  );
}

// Each role's counts are a superset of the one before, so only what the API sends is shown.
export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error, isPending, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: fetchDashboard,
  });

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  return (
    <section className="max-w-3xl space-y-4">
      <h1 className="text-lg font-semibold">Dashboard</h1>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Today" value={`${data.today.hours} hours`} to="/timesheet">
          <StatusBadge status={data.today.status} />
        </StatCard>
        <StatCard label="This week" value={`${data.week.hours} hours`} to="/reports/me" />
        <StatCard label="Missing days, last 14" value={data.missingDays} to="/timesheet" />
        <StatCard label="Rejected days" value={data.rejectedDays} to="/timesheet" />
        {data.awaitingApproval !== undefined && (
          <StatCard label="Awaiting your approval" value={data.awaitingApproval} to="/approvals" />
        )}
        {user.role === 'admin' && (
          <>
            <StatCard label="Active employees" value={data.activeEmployees} to="/admin/employees" />
            <StatCard label="Active projects" value={data.activeProjects} to="/admin/projects" />
          </>
        )}
      </ul>
    </section>
  );
}
