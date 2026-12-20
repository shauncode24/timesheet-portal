import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { fetchAllEmployees } from '../../api/employees.js';
import { setProjectMembers } from '../../api/projects.js';
import Modal from '../../components/Modal.jsx';
import { EmptyState, ErrorState, Loading } from '../../components/PageState.jsx';
import { useToast } from '../../hooks/useToast.js';

export default function MembersDialog({ project, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [selected, setSelected] = useState(() => new Set(project.memberIds));
  const employees = useQuery({
    queryKey: ['employees', 'all'],
    queryFn: () => fetchAllEmployees({}),
  });

  const save = useMutation({
    mutationFn: () => setProjectMembers(project._id, [...selected]),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      showToast('Members saved', 'success');
      onClose();
    },
  });

  const toggle = (id) =>
    setSelected((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Inactive employees are offered only if they are already members, so they can be removed.
  const options = employees.data?.filter(
    (employee) => employee.isActive || project.memberIds.includes(employee._id),
  );

  return (
    <Modal title={`Members of ${project.code}`} onClose={onClose}>
      {employees.isPending && <Loading />}
      {employees.error && <ErrorState error={employees.error} onRetry={employees.refetch} />}
      {options?.length === 0 && <EmptyState>No employees yet.</EmptyState>}
      {options?.length > 0 && (
        <>
          <ul className="mb-3 max-h-72 space-y-1 overflow-y-auto">
            {options.map((employee) => (
              <li key={employee._id}>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={selected.has(employee._id)}
                    onChange={() => toggle(employee._id)}
                  />
                  {employee.name} ({employee.employeeCode}){!employee.isActive && ' (inactive)'}
                </label>
              </li>
            ))}
          </ul>
          <button
            type="button"
            className="btn btn-primary"
            disabled={save.isPending}
            onClick={() => save.mutate()}
          >
            Save {selected.size} member(s)
          </button>
        </>
      )}
    </Modal>
  );
}
