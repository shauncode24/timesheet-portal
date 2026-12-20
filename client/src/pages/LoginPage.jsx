import { useForm } from 'react-hook-form';
import { Navigate, useLocation } from 'react-router';
import FormField from '../components/FormField.jsx';
import { useAuth } from '../hooks/useAuth.js';
import { applyServerErrors } from '../utils/formErrors.js';

export default function LoginPage() {
  const { user, login } = useAuth();
  const location = useLocation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm();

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
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="card w-full max-w-sm space-y-4">
        <h1 className="text-lg font-semibold">TimeSheet Portal</h1>

        <FormField label="Email" error={errors.email?.message}>
          <input
            type="email"
            autoComplete="username"
            className="input"
            {...register('email', { required: 'Required' })}
          />
        </FormField>

        <FormField label="Password" error={errors.password?.message}>
          <input
            type="password"
            autoComplete="current-password"
            className="input"
            {...register('password', { required: 'Required' })}
          />
        </FormField>

        {errors.root && (
          <p role="alert" className="text-sm text-danger">
            {errors.root.message}
          </p>
        )}

        <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full">
          {isSubmitting ? 'Logging in…' : 'Log in'}
        </button>
      </form>
    </main>
  );
}
