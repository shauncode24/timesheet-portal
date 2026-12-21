import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAllEmployees } from '../../api/employees.js';
import { ErrorState, Loading } from '../../components/PageState.jsx';
import MembersDialog from './MembersDialog.jsx';

// Everyone who can be a member, with the members highlighted. "Update members" opens the picker.
export default function ProjectMembers({ project }) {
  const [picking, setPicking] = useState(false);
  const employees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });

  const people = (employees.data ?? []).filter(
    (employee) => employee.isActive || project.memberIds.includes(employee._id),
  );

  return (
    <div className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="eyebrow">
          Members · {project.memberIds.length} of {people.length} selected
        </h2>
        <button type="button" className="btn" onClick={() => setPicking(true)}>
          Update members
        </button>
      </div>
      {employees.isPending && <Loading />}
      {employees.error && <ErrorState error={employees.error} onRetry={employees.refetch} />}
      <ul className="flex flex-wrap gap-2">
        {people.map((employee) => {
          const member = project.memberIds.includes(employee._id);
          return (
            <li key={employee._id}>
              <span className={`badge ${member ? 'badge-active' : 'badge-draft'}`}>
                {employee.name}
                <span className="sr-only">{member ? ' (member)' : ' (not a member)'}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-sm text-ink-muted">Removing a member never changes their existing entries.</p>
      {picking && <MembersDialog project={project} onClose={() => setPicking(false)} />}
    </div>
  );
}
