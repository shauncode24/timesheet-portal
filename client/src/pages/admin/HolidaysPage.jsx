import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createHoliday, deleteHoliday, fetchHolidays } from '../../api/holidays.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import { useToast } from '../../hooks/useToast.js';
import { formatDate, today } from '../../utils/dates.js';
import { applyServerErrors } from '../../utils/formErrors.js';

function AddHolidayForm({ onAdded }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors },
  } = useForm();

  const add = useMutation({
    mutationFn: createHoliday,
    onSuccess: (holiday) => {
      // Day types, shown on the timesheet, depend on holidays.
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      showToast('Holiday added', 'success');
      reset();
      onAdded(Number(holiday.date.slice(0, 4)));
    },
    onError: (error) => applyServerErrors(error, setError, ['date', 'name']),
  });

  return (
    <form
      onSubmit={handleSubmit((values) => add.mutate(values))}
      noValidate
      className="card grid items-start gap-3 sm:grid-cols-[1fr_2fr_auto]"
    >
      <FormField label="Date" error={errors.date?.message}>
        <input type="date" className="input" {...register('date', { required: 'Required' })} />
      </FormField>
      <FormField label="Name" error={errors.name?.message ?? errors.root?.message}>
        <input
          className="input"
          {...register('name', {
            required: 'Required',
            minLength: { value: 2, message: 'Must be at least 2 characters' },
            maxLength: { value: 100, message: 'Must be at most 100 characters' },
          })}
        />
      </FormField>
      <button type="submit" className="btn btn-primary sm:mt-6" disabled={add.isPending}>
        Add holiday
      </button>
    </form>
  );
}

export default function HolidaysPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const currentYear = Number(today().slice(0, 4));
  const [year, setYear] = useState(currentYear);
  const [deleting, setDeleting] = useState(null);
  const list = useQuery({ queryKey: ['holidays', year], queryFn: () => fetchHolidays(year) });

  const remove = useMutation({
    mutationFn: (holiday) => deleteHoliday(holiday._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      showToast('Holiday deleted', 'success');
    },
    onSettled: () => setDeleting(null),
  });

  const columns = [
    {
      key: 'date',
      label: 'Date',
      sortValue: (row) => row.date,
      render: (row) => formatDate(row.date, { weekday: 'short', day: 'numeric', month: 'long' }),
    },
    { key: 'name', label: 'Name', sortValue: (row) => row.name },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <button type="button" className="btn btn-danger" onClick={() => setDeleting(row)}>
          Delete
        </button>
      ),
    },
  ];

  return (
    <section className="space-y-4">
      <h1 className="text-lg font-semibold">Holidays</h1>
      <AddHolidayForm onAdded={setYear} />

      <div className="flex items-center gap-2">
        <button type="button" className="btn" onClick={() => setYear(year - 1)}>
          Previous year
        </button>
        <span className="font-semibold">{year}</span>
        <button type="button" className="btn" onClick={() => setYear(year + 1)}>
          Next year
        </button>
      </div>

      <DataTable
        caption={`Holidays in ${year}`}
        columns={columns}
        rows={list.data ?? []}
        isLoading={list.isPending}
        error={list.error}
        onRetry={list.refetch}
        emptyMessage={`No holidays in ${year}.`}
      />

      {deleting && (
        <ConfirmDialog
          title="Delete holiday"
          message={`${deleting.name} on ${deleting.date} will become a normal day.`}
          confirmLabel="Delete"
          isDanger
          isBusy={remove.isPending}
          onConfirm={() => remove.mutate(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
    </section>
  );
}
