import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { changePassword } from '../api/auth.js';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { applyServerErrors } from '../utils/formErrors.js';
import { passwordRules } from '../utils/validation.js';

export default function ChangePasswordPage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm();

  const onSubmit = async ({ currentPassword, newPassword }) => {
    try {
      const updated = await changePassword({ currentPassword, newPassword });
      const wasForced = user.mustChangePassword;
      setUser(updated);
      reset();
      showToast('Password changed', 'success');
      if (wasForced) navigate('/', { replace: true });
    } catch (error) {
      applyServerErrors(error, setError, ['currentPassword', 'newPassword']);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="card max-w-sm space-y-4">
      <h1 className="text-lg font-semibold">Change password</h1>
      {user.mustChangePassword && (
        <p className="text-sm text-warning">Set a new password before you continue.</p>
      )}

      <FormField label="Current password" error={errors.currentPassword?.message}>
        <input
          type="password"
          autoComplete="current-password"
          className="input"
          {...register('currentPassword', { required: 'Required' })}
        />
      </FormField>

      <FormField
        label="New password"
        hint="At least 8 characters, with a letter and a digit"
        error={errors.newPassword?.message}
      >
        <input
          type="password"
          autoComplete="new-password"
          className="input"
          {...register('newPassword', passwordRules)}
        />
      </FormField>

      <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
        <input
          type="password"
          autoComplete="new-password"
          className="input"
          {...register('confirmPassword', {
            required: 'Required',
            validate: (value, values) => value === values.newPassword || 'Passwords do not match',
          })}
        />
      </FormField>

      {errors.root && (
        <p role="alert" className="text-sm text-danger">
          {errors.root.message}
        </p>
      )}

      <button type="submit" disabled={isSubmitting} className="btn btn-primary">
        {isSubmitting ? 'Saving…' : 'Change password'}
      </button>
    </form>
  );
}
