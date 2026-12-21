import { useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { changePassword } from '../api/auth.js';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { useToast } from '../hooks/useToast.js';
import { applyServerErrors } from '../utils/formErrors.js';
import { passwordRules } from '../utils/validation.js';

const CHECKS = [
  ['At least 8 characters', (v) => v.length >= 8],
  ['At least one letter', (v) => /[A-Za-z]/.test(v)],
  ['At least one digit', (v) => /\d/.test(v)],
];

export default function ChangePasswordPage() {
  const { user, setUser, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { register, handleSubmit, setError, reset, control, formState: { errors, isSubmitting } } = useForm();
  const typed = useWatch({ control, name: 'newPassword' }) ?? '';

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
    <div className={`mx-auto w-full max-w-[26rem] space-y-4 ${user.mustChangePassword ? '' : 'mt-10'}`}>
      {user.mustChangePassword && (
        <p className="rounded-lg border border-accent/25 bg-accent-soft px-5 py-4 text-sm">
          You must set a new password before using the portal.
        </p>
      )}
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-3.5">
        <h1 className="text-xl font-semibold">Choose a new password</h1>
        <FormField label={user.mustChangePassword ? 'Current (temporary) password' : 'Current password'}
          error={errors.currentPassword?.message}>
          <input type="password" autoComplete="current-password" className="input"
            {...register('currentPassword', { required: 'Required' })} />
        </FormField>
        <FormField label="New password" error={errors.newPassword?.message}>
          <input type="password" autoComplete="new-password" className="input"
            {...register('newPassword', passwordRules)} />
        </FormField>
        <FormField label="Confirm new password" error={errors.confirmPassword?.message}>
          <input type="password" autoComplete="new-password" className="input"
            {...register('confirmPassword', {
              required: 'Required',
              validate: (value, values) => value === values.newPassword || 'Passwords do not match',
            })} />
        </FormField>
        <ul className="text-sm" aria-label="Password rules">
          {CHECKS.map(([label, test]) => (
            <li key={label} className={typed && !test(typed) ? 'text-danger' : ''}>
              {test(typed) ? '✓' : '✗'} {label}
            </li>
          ))}
        </ul>
        {errors.root && <p role="alert" className="alert-box">{errors.root.message}</p>}
        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
          {isSubmitting ? 'Saving…' : 'Update password'}
        </button>
      </form>
      {user.mustChangePassword && (
        <button type="button" className="text-sm text-ink-muted underline" onClick={logout}>
          Log out
        </button>
      )}
    </div>
  );
}