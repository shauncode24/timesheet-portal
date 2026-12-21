import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { createHoliday, deleteHoliday, fetchHolidays } from '../../api/holidays.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import DataTable from '../../components/DataTable.jsx';
import FormField from '../../components/FormField.jsx';
import PageHeader from '../../components/PageHeader.jsx';
import { useToast } from '../../hooks/useToast.js';
import { formatDate, today } from '../../utils/dates.js';
import { applyServerErrors } from '../../utils/formErrors.js';

const dayName = (date) => ([0, 6].includes(new Date(`${date}T00:00:00Z`).getUTCDay()) ? 'Weekend' : 'Weekday');

function AddHolidayForm({ onAdded }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { register, handleSubmit, setError, reset, formState: { errors } } = useForm();

  const add = useMutation({
    mutationFn: createHoliday,
    onSuccess: (holiday) => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showToast('Holiday added', 'success');
      reset();
      onAdded(Number(holiday.date.slice(0, 4)));
    },
    onError: (error) =>
      applyServerErrors(
        error.code === 'DUPLICATE_KEY'
          ? { message: 'A holiday already exists on this date.' }
          : error,
        setError,
        ['date', 'name'],
      ),
  });

  return (
    <form onSubmit={handleSubmit((values) => add.mutate(values))} noValidate className="card space-y-4">
      <h2 className="eyebrow !text-[13px]">Add holiday</h2>
      <FormField label="Date" error={errors.date?.message}>
        <input type="date" className="input" {...register('date', { required: 'Required' })} />
      </FormField>
      <FormField label="Name" error={errors.name?.message}>
        <input className="input" placeholder="e.g. Christmas Eve"
          {...register('name', {
            required: 'Required',
            minLength: { value: 2, message: 'Must be at least 2 characters' },
            maxLength: { value: 100, message: 'Must be at most 100 characters' },
          })} />
      </FormField>
      {errors.root && <p role="alert" className="alert-box">{errors.root.message}</p>}
      <button type="submit" className="btn btn-primary w-full" disabled={add.isPending}>Add holiday</button>
    </form>
  );
}

export default function HolidaysPage() {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [year, setYear] = useState(Number(today().slice(0, 4)));
  const [deleting, setDeleting] = useState(null);
  const list = useQuery({ queryKey: ['holidays', year], queryFn: () => fetchHolidays(year) });

  const remove = useMutation({
    mutationFn: (holiday) => deleteHoliday(holiday._id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['holidays'] });
      queryClient.invalidateQueries({ queryKey: ['timesheet'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      showToast('Holiday deleted', 'success');
    },
    onSettled: () => setDeleting(null),
  });

  const columns = [
    { key: 'date', label: 'Date', sortValue: (row) => row.date },
    { key: 'day', label: 'Day', render: (row) => dayName(row.date) },
    { key: 'name', label: 'Name', sortValue: (row) => row.name },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <button type="button" className="btn" onClick={() => setDeleting(row)}>Delete</button>
      ),
    },
  ];

  return (
    <section>
      <PageHeader title="Holidays" subtitle="Holidays affect day-type only: entries stay optional on those dates">
        <div className="flex items-center gap-3">
          <button type="button" className="btn" aria-label="Previous year" onClick={() => setYear(year - 1)}>‹</button>
          <span className="font-semibold">{year}</span>
          <button type="button" className="btn" aria-label="Next year" onClick={() => setYear(year + 1)}>›</button>
        </div>
      </PageHeader>

      <div className="grid items-start gap-5 lg:grid-cols-[1fr_20rem]">
        <DataTable
          caption={`Holidays in ${year}`}
          columns={columns}
          rows={list.data ?? []}
          isLoading={list.isPending}
          error={list.error}
          onRetry={list.refetch}
          emptyMessage={`No holidays in ${year}.`}
        />
        <AddHolidayForm onAdded={setYear} />
      </div>

      {deleting && (
        <ConfirmDialog
          title="Delete holiday"
          message={`${deleting.name} on ${formatDate(deleting.date)} will become a normal day.`}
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