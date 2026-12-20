import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAllEmployees } from '../../api/employees.js';
import { fetchProjects } from '../../api/projects.js';
import { fetchReport } from '../../api/reports.js';
import CsvExportButton from '../../components/CsvExportButton.jsx';
import FormField from '../../components/FormField.jsx';
import MonthlyGrid, { GridLegend } from '../../components/MonthlyGrid.jsx';
import MonthPicker from '../../components/MonthPicker.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import StatusFilter, { COUNTED_STATUSES } from '../../components/StatusFilter.jsx';
import { useDebouncedValue } from '../../hooks/useDebouncedValue.js';
import { today } from '../../utils/dates.js';

export default function MonthlyPage() {
  const [filters, setFilters] = useState(() => ({
    month: today().slice(0, 7),
    employeeId: '',
    projectId: '',
    department: '',
    status: COUNTED_STATUSES,
  }));
  const query = useDebouncedValue(filters);
  const report = useQuery({
    queryKey: ['reports', 'monthly', query],
    queryFn: () => fetchReport('monthly', query),
  });
  const employees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });
  const projects = useQuery({
    queryKey: ['projects', 'all'],
    queryFn: () => fetchProjects({ limit: 100 }),
  });

  const set = (name) => (value) => setFilters((current) => ({ ...current, [name]: value }));
  const fromEvent = (name) => (event) => set(name)(event.target.value);

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-semibold">Monthly grid</h1>
        <CsvExportButton
          path="monthly"
          filters={query}
          filename={`monthly_${query.month}.csv`}
          disabled={!report.data?.rows.length}
        />
      </div>

      <div className="card grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <MonthPicker value={filters.month} onChange={set('month')} />
        <FormField label="Employee" error={employees.error?.message}>
          <select className="input" value={filters.employeeId} onChange={fromEvent('employeeId')}>
            <option value="">All</option>
            {employees.data?.map((employee) => (
              <option key={employee._id} value={employee._id}>
                {employee.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Project" error={projects.error?.message}>
          <select className="input" value={filters.projectId} onChange={fromEvent('projectId')}>
            <option value="">All</option>
            {projects.data?.items.map((project) => (
              <option key={project._id} value={project._id}>
                {project.code} · {project.name}
              </option>
            ))}
          </select>
        </FormField>
        <FormField label="Department">
          <input className="input" value={filters.department} onChange={fromEvent('department')} />
        </FormField>
        <StatusFilter value={filters.status} onChange={set('status')} />
      </div>

      <GridLegend />

      {report.isPending && <Loading />}
      {report.error && <ErrorState error={report.error} onRetry={report.refetch} />}
      {report.data?.rows.length === 0 && <EmptyState>No employees match these filters.</EmptyState>}
      {report.data?.rows.length > 0 && <MonthlyGrid grid={report.data} />}
    </section>
  );
}
