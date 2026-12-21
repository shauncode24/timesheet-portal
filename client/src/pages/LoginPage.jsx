import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { applyServerErrors } from '../utils/formErrors.js';

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm();

  if (user) return <Navigate to={location.state?.from ?? '/'} replace />;

  const onSubmit = async (values) => {
    try {
      await login(values);
    } catch (error) {
      applyServerErrors(error, setError, ['email', 'password']);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-[26rem]">
        <p className="font-serif mb-3 text-xl font-semibold text-accent">TimeSheet Portal</p>
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-3.5">
          <div>
            <h1 className="text-xl font-semibold">Sign in</h1>
            <p className="mt-1 text-sm text-ink-muted">Accounts are created by your admin. There is no public signup.</p>
          </div>
          <FormField label="Email" error={errors.email?.message}>
            <input type="email" autoComplete="username" placeholder="you@company.com" className="input"
              {...register('email', { required: 'Required' })} />
          </FormField>
          <FormField label="Password" error={errors.password?.message}>
            <input type="password" autoComplete="current-password" className="input"
              {...register('password', { required: 'Required' })} />
          </FormField>
          {errors.root && <p role="alert" className="alert-box">{errors.root.message}</p>}
          <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
            {isSubmitting ? 'Signing in…' : 'Sign in'}
          </button>
          <p className="text-xs text-ink-muted">
            Too many attempts? Login is limited to 10 tries per 15 minutes. Contact your admin to reset a password.
          </p>
        </form>
      </div>
    </main>
  );
}