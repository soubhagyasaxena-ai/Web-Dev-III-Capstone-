import { useAuth } from '../context/AuthContext.jsx';
import { useWorkspace } from '../context/WorkspaceContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useForm } from '../hooks/useForm.js';
import { authService } from '../services/index.js';
import { email, httpUrl, matches, maxLength, password, required } from '../utils/validators.js';
import { Avatar, Card, PageHeader } from '../components/ui/index.jsx';
import { Field, FormError } from '../components/ui/Field.jsx';
import { Button } from '../components/ui/Button.jsx';

export function Profile() {
  const { user, setUser } = useAuth();
  const { list, workspace, select } = useWorkspace();
  const toast = useToast();

  const profile = useForm(
    { name: user.name, email: user.email, avatarUrl: user.avatarUrl ?? '' },
    { name: [required('Name'), maxLength(60)], email: [email], avatarUrl: [httpUrl] },
    async (v) => { setUser({ ...(await authService.updateProfile(v)) }); toast.success('Profile updated.'); },
  );
  const account = useForm(
    { emailNotifications: user.preferences?.emailNotifications ?? false },
    {},
    async (v) => { setUser({ ...(await authService.updateProfile({ preferences: v })) }); toast.success('Preference saved.'); },
  );
  const pwd = useForm(
    { currentPassword: '', newPassword: '', confirm: '' },
    { currentPassword: [required('Current password')], newPassword: [password], confirm: [matches('newPassword', 'Passwords do not match.')] },
    async ({ confirm, ...body }) => {
      await authService.changePassword(body);
      pwd.setValues({ currentPassword: '', newPassword: '', confirm: '' });
      toast.success('Password changed.');
    },
  );

  return (
    <>
      <PageHeader title="Profile and settings" />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Card title="Your profile">
          <form onSubmit={profile.handleSubmit} noValidate className="space-y-4">
            <FormError message={profile.formError} />
            <Avatar user={{ name: profile.values.name, avatarUrl: httpUrl(profile.values.avatarUrl) ? '' : profile.values.avatarUrl }} size="size-16" />
            <Field label="Avatar image link (optional)" placeholder="https://…" {...profile.bind('avatarUrl')} />
            <Field label="Name" {...profile.bind('name')} />
            <Field label="Email" type="email" {...profile.bind('email')} />
            <Button type="submit" busy={profile.busy}>Save profile</Button>
          </form>
        </Card>
        <div className="space-y-4">
          <Card title="Change password">
            <form onSubmit={pwd.handleSubmit} noValidate className="space-y-4">
              <FormError message={pwd.formError} />
              <Field label="Current password" type="password" autoComplete="current-password" {...pwd.bind('currentPassword')} />
              <Field label="New password" type="password" autoComplete="new-password" {...pwd.bind('newPassword')} />
              <Field label="Confirm new password" type="password" autoComplete="new-password" {...pwd.bind('confirm')} />
              <Button type="submit" busy={pwd.busy}>Change password</Button>
            </form>
          </Card>
          <Card title="Preferences">
            <form onSubmit={account.handleSubmit} className="space-y-4">
              <FormError message={account.formError} />
              <Field label="Default workspace on this device" as="select" value={workspace.id} onChange={(e) => select(e.target.value)} options={list.map((w) => ({ value: w.id, label: w.name }))} />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" className="mt-1 accent-brand-600" checked={account.values.emailNotifications} onChange={(e) => account.set('emailNotifications', e.target.checked)} />
                <span>Email me about notifications<span className="block text-xs text-slate-500">Stores your choice. Sending email needs an email service on the server.</span></span>
              </label>
              <Button type="submit" variant="secondary" busy={account.busy}>Save preference</Button>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
