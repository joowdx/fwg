import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Button } from '@/admin/components/ui/button';
import { Input } from '@/admin/components/ui/input';
import { Label } from '@/admin/components/ui/label';
import { authClient } from '@/admin/lib/auth-client';
import { AuthCard, FormError } from './AuthCard';

export default function Forgot() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await authClient.requestPasswordReset({
      email: String(new FormData(e.currentTarget).get('email')),
      redirectTo: '/admin/set-password',
    });
    setBusy(false);
    // Same message whether or not the account exists.
    if (error && error.status !== 404) setError(error.message ?? 'Could not send the email. Try again.');
    else setSent(true);
  };

  if (sent) {
    return (
      <AuthCard title="Check your email" description="If that address belongs to a team member, a link to set a new password is on its way.">
        <Button asChild variant="outline" className="w-full"><Link to="/login">Back to sign in</Link></Button>
      </AuthCard>
    );
  }
  return (
    <AuthCard title="Reset password" description="We'll email you a link to set a new one.">
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" autoComplete="email" required autoFocus />
        </div>
        <FormError message={error} />
        <Button type="submit" disabled={busy}>{busy ? 'Sending…' : 'Send link'}</Button>
        <Link to="/login" className="text-center text-sm text-muted-foreground hover:underline">Back to sign in</Link>
      </form>
    </AuthCard>
  );
}
