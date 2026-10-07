import { Link } from 'react-router';
import { Button } from '@/admin/components/ui/button';
import { AuthCard } from './AuthCard';

// Password emails are off for now: an admin issues a new set-password link from Team instead.
export default function Forgot() {
  return (
    <AuthCard title="Forgot your password?" description="Ask an admin to send you a new password link. They can make one from the Team page and send it by WhatsApp.">
      <Button asChild variant="outline" className="w-full"><Link to="/login">Back to sign in</Link></Button>
    </AuthCard>
  );
}
