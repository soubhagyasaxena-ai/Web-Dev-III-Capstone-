import { useState } from 'react';
import { Link, useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { authService } from '../services/index.js';
import { USE_MOCK } from '../services/api.js';
import { email, matches, maxLength, password, required } from '../utils/validators.js';
import { AuthLayout } from '../layouts/AuthLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';

const linkClass = 'font-semibold text-brand-600 hover:underline';

export function Login() {
  const { login } = useAuth();
  const { state } = useLocation(); // keeps an invite link's destination when switching to sign-up
  const form = useForm({ email: '', password: '' }, { email: [email], password: [required('Password')] }, login);
  const preview = (role) => login({ email: `${role}@example.com`, password: 'preview' });
  return (
    <AuthLayout title="Welcome back" subtitle="Log in to your workspace.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="current-password" {...form.bind('password')} />
        <div className="text-right text-sm"><Link to="/forgot-password" className={linkClass}>Forgot password?</Link></div>
        <Button type="submit" busy={form.busy} className="w-full">Log in</Button>
      </form>
      {USE_MOCK && (
        <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3">
          <p className="mb-2 text-xs font-medium text-amber-900">Preview the interface as:</p>
          <div className="flex flex-wrap gap-2">
            {['owner', 'manager', 'member'].map((r) => <Button key={r} size="sm" variant="secondary" onClick={() => preview(r)} className="capitalize">{r}</Button>)}
          </div>
        </div>
      )}
      <p className="mt-6 text-center text-sm text-slate-500">New here? <Link to="/register" state={state} className={linkClass}>Create an account</Link></p>
    </AuthLayout>
  );
}

export function Register() {
  const { register } = useAuth();
  const form = useForm(
    { name: '', email: '', password: '', confirm: '' },
    { name: [required('Name'), maxLength(60)], email: [email], password: [password], confirm: [required('Confirmation'), matches('password', 'Passwords do not match.')] },
    ({ confirm, ...body }) => register(body),
  );
  return (
    <AuthLayout title="Create your account" subtitle="Then create a workspace or join your team's.">
      <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
        <FormError message={form.formError} />
        <Field label="Full name" autoComplete="name" {...form.bind('name')} />
        <Field label="Email" type="email" autoComplete="email" {...form.bind('email')} />
        <Field label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." {...form.bind('password')} />
        <Field label="Confirm password" type="password" autoComplete="new-password" {...form.bind('confirm')} />
        <Button type="submit" busy={form.busy} className="w-full">Create account</Button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link to="/login" className={linkClass}>Log in</Link></p>
    </AuthLayout>
  );
}

export function ForgotPassword() {
  const [sent, setSent] = useState(false);
  const form = useForm({ email: '' }, { email: [email] }, async (v) => { await authService.forgotPassword(v.email); setSent(true); });
  return (
    <AuthLayout title="Reset your password" subtitle="Enter the email you registered with.">
      {sent ? (
        <p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
          {USE_MOCK ? 'Preview only: no email is sent.' : 'If an account exists for that email, reset instructions are on their way.'}
        </p>
      ) : (
        <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
          <FormError message={form.formError} />
          <Field label="Email" type="email" {...form.bind('email')} />
          <Button type="submit" busy={form.busy} className="w-full">Send reset link</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/login" className={linkClass}>Back to log in</Link></p>
    </AuthLayout>
  );
}

export function ResetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');
  const form = useForm(
    { password: '', confirm: '' },
    { password: [password], confirm: [required('Confirmation'), matches('password', 'Passwords do not match.')] },
    async (v) => { await authService.resetPassword({ token, password: v.password }); navigate('/login'); },
  );
  return (
    <AuthLayout title="Choose a new password" subtitle="This replaces your old password.">
      {!token ? <FormError message="This reset link is incomplete. Request a new one." /> : (
        <form onSubmit={form.handleSubmit} noValidate className="space-y-4">
          <FormError message={form.formError} />
          <Field label="New password" type="password" {...form.bind('password')} />
          <Field label="Confirm password" type="password" {...form.bind('confirm')} />
          <Button type="submit" busy={form.busy} className="w-full">Update password</Button>
        </form>
      )}
      <p className="mt-6 text-center text-sm"><Link to="/forgot-password" className={linkClass}>Request a new link</Link></p>
    </AuthLayout>
  );
}
