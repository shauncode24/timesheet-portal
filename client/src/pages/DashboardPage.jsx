import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { fetchDashboard } from '../api/dashboard.js';
import { ErrorState, Loading } from '../components/PageState.jsx';
import PageHeader from '../components/PageHeader.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { ORG_TIMEZONE, formatDate, today } from '../utils/dates.js';

function Stat({ label, value, note, tone = '', to, children }) {
  return (
    <li>
      <Link to={to} className="card block h-full hover:border-accent">
        <p className="text-ink-muted">{label}</p>
        <p className={`font-serif my-1 text-[2.4rem] leading-none font-semibold ${tone}`}>{value}</p>
        {children ?? <p className="text-sm text-ink-muted">{note}</p>}
      </Link>
    </li>
  );
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: ORG_TIMEZONE }).format(new Date()),
  );
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

function Attention({ badge, tone, title, text, to, action }) {
  return (
    <li className="flex items-center justify-between gap-4 border-b border-line py-4 last:border-b-0">
      <div className="flex items-start gap-3">
        <span className={`badge badge-${tone} mt-0.5`}>{badge}</span>
        <div>
          <p className="font-semibold">{title}</p>
          <p className="text-sm text-ink-muted">{text}</p>
        </div>
      </div>
      <Link to={to} className="btn shrink-0">{action}</Link>
    </li>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const { data, error, isPending, refetch } = useQuery({ queryKey: ['dashboard'], queryFn: fetchDashboard });

  if (isPending) return <Loading />;
  if (error) return <ErrorState error={error} onRetry={refetch} />;

  const isWeekend = [0, 6].includes(new Date(`${today()}T00:00:00Z`).getUTCDay());
  const manager = data.awaitingApproval !== undefined;
  const items = [
    data.rejectedDays > 0 && ['REJECTED', 'rejected', `${data.rejectedDays} rejected day(s)`, 'Edit the entries and resubmit.', '/timesheet', 'Open day'],
    data.missingDays > 0 && ['MISSING', 'draft', `${data.missingDays} working day(s) have no entries`, 'Inside the 14-day backdate window.', '/timesheet', 'Log time'],
    manager && data.awaitingApproval > 0 && ['PENDING', 'pending', `${data.awaitingApproval} days awaiting your approval`, 'From the people you review.', '/approvals', 'Review'],
  ].filter(Boolean);

  return (
    <section>
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle={formatDate(today(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      >
        <Link to="/timesheet" className="btn btn-primary">Log today’s time</Link>
      </PageHeader>

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Today" value={`${data.today.hours.toFixed(2)} h`} to="/timesheet"
          note={isWeekend ? 'Weekend · entries optional' : undefined}>
          {!isWeekend && <StatusBadge status={data.today.status} />}
        </Stat>
        <Stat label="This week" value={`${data.week.hours.toFixed(2)} h`} note="of 40 h working target" to="/reports/me" />
        <Stat label="Missing days (14 d)" value={data.missingDays} tone="text-warning"
          note="Working days with no entries" to="/timesheet" />
        <Stat label="Rejected days" value={data.rejectedDays} tone="text-danger" note="Needs your edit" to="/timesheet" />
      </ul>

      {manager && (
        <ul className="mt-4 grid gap-4 sm:grid-cols-3">
          <Stat label="Awaiting approval" value={data.awaitingApproval} tone="text-info"
            note="Days from your direct reports" to="/approvals" />
          {user.role === 'admin' && (
            <>
              <Stat label="Active employees" value={data.activeEmployees} note="Admin overview" to="/admin/employees" />
              <Stat label="Active projects" value={data.activeProjects} note="Admin overview" to="/admin/projects" />
            </>
          )}
        </ul>
      )}

      <div className="card mt-6">
        <h2 className="eyebrow mb-2 !text-[13px]">Needs your attention</h2>
        {items.length === 0 ? (
          <p className="py-4 text-ink-muted">Nothing needs your attention.</p>
        ) : (
          <ul>
            {items.map(([badge, tone, title, text, to, action]) => (
              <Attention key={badge} {...{ badge, tone, title, text, to, action }} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}