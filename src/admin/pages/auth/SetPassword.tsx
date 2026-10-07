import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { Button } from '@/admin/components/ui/button';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { authClient } from '@/admin/lib/auth-client';
import { AuthCard, FormError } from './AuthCard';

// Used by invites, the first admin and forgotten passwords: all of them arrive with ?token=.
export default function SetPassword() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');
  const [error, setError] = useState<string | null>(params.get('error') ? 'This link has expired or was already used.' : null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const password = String(f.get('password'));
    if (password !== f.get('confirm')) return setError("The passwords don't match.");
    setBusy(true);
    setError(null);
    const { error } = await authClient.resetPassword({ newPassword: password, token: token! });
    setBusy(false);
    if (error) return setError(error.code === 'INVALID_TOKEN' ? 'This link has expired or was already used.' : error.message ?? 'Could not set the password.');
    toast.success('Password set. Sign in to continue.');
    navigate('/login', { replace: true });
  };

  if (!token) {
    return (
      <AuthCard title="Link not valid" description="Ask an admin for a new invite, or request a reset link.">
        <Button asChild variant="outline" className="w-full"><Link to="/forgot">Request a reset link</Link></Button>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Set your password" description="At least 10 characters.">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="password">New password</Label>
          <Input id="password" name="password" type="password" autoComplete="new-password" minLength={10} required autoFocus />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="confirm">Repeat password</Label>
          <Input id="confirm" name="confirm" type="password" autoComplete="new-password" minLength={10} required />
        </div>
        <FormError message={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : 'Set password'}</Button>
      </form>
    </AuthCard>
  );
}
