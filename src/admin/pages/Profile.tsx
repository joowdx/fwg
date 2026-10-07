import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '@/admin/components/Shell';
import { Button } from '@/admin/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/admin/components/ui/card';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { authClient, type Me } from '@/admin/lib/auth-client';
import { FormError } from './auth/AuthCard';

export default function Profile({ me }: { me: Me }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('newPassword') !== f.get('confirm')) return setError("The new passwords don't match.");
    setBusy(true);
    setError(null);
    const { error } = await authClient.changePassword({
      currentPassword: String(f.get('currentPassword')),
      newPassword: String(f.get('newPassword')),
      revokeOtherSessions: true,
    });
    setBusy(false);
    if (error) return setError(error.code === 'INVALID_PASSWORD' ? 'Your current password is wrong.' : error.message ?? 'Could not change the password.');
    form.reset();
    toast.success('Password changed. Other devices were signed out.');
  };

  return (
    <div className="max-w-xl">
      <PageHeader title="Profile" />
      <Card className="mb-6">
        <CardContent className="grid gap-1 text-sm">
          <p className="text-base font-medium">{me.name}</p>
          <p className="text-muted-foreground">{me.email}</p>
          <p className="capitalize text-muted-foreground">{me.role}</p>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="newPassword">New password</Label>
              <Input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={10} required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="confirm">Repeat new password</Label>
              <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
            </div>
            <FormError message={error} />
            <Button type="submit" disabled={busy} className="justify-self-start">{busy ? 'Saving…' : 'Change password'}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
