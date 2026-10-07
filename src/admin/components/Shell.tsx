import { CalendarDays, ClipboardList, LayoutDashboard, LogOut, Menu, UserRound, Users, CalendarCheck, Sparkles, Newspaper, Settings2, MessageSquareQuote, CircleHelp } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { NavLink, useNavigate } from 'react-router';
import { Button } from '@/admin/components/ui/button';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/admin/components/ui/sheet';
import { authClient, type Me } from '@/admin/lib/auth-client';
import { cn } from '@/admin/lib/utils';

const ADMIN_NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/bookings', label: 'Bookings', icon: ClipboardList },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/staff', label: 'Team', icon: Users },
  { to: '/services', label: 'Services', icon: Sparkles },
  { to: '/reviews', label: 'Reviews', icon: MessageSquareQuote },
  { to: '/faqs', label: 'FAQ', icon: CircleHelp },
  { to: '/posts', label: 'Blog', icon: Newspaper },
  { to: '/settings', label: 'Settings', icon: Settings2 },
  { to: '/schedule', label: 'My jobs', icon: CalendarCheck },
];
const STAFF_NAV = [{ to: '/', label: 'My jobs', icon: CalendarCheck, end: true }];

function Nav({ me, onNavigate }: { me: Me; onNavigate?: () => void }) {
  const navigate = useNavigate();
  const items = me.role === 'admin' ? ADMIN_NAV : STAFF_NAV;
  const signOut = async () => {
    await authClient.signOut();
    navigate('/login', { replace: true });
  };
  return (
    <div className="flex h-full flex-col gap-1 p-3">
      <a href="/" className="mb-4 flex items-center gap-2 px-2 py-1 font-semibold">
        <img src="/favicon.png" alt="" className="size-7 rounded-full" />
        Filipino Workers
      </a>
      <nav aria-label="Main" className="flex flex-col gap-1">
        {items.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors hover:bg-accent', isActive && 'bg-accent')}
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-1 border-t pt-3">
        <NavLink to="/profile" onClick={onNavigate} className={({ isActive }) => cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm hover:bg-accent', isActive && 'bg-accent')}>
          <UserRound className="size-4" />
          <span className="min-w-0 flex-1 truncate">{me.name}</span>
        </NavLink>
        <button onClick={signOut} className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-accent">
          <LogOut className="size-4" />
          Sign out
        </button>
      </div>
    </div>
  );
}

export default function Shell({ me, children }: { me: Me; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground">Skip to content</a>
      <aside className="sticky top-0 hidden h-dvh border-r bg-sidebar md:block">
        <Nav me={me} />
      </aside>
      <header className="sticky top-0 z-30 flex items-center gap-2 border-b bg-background/90 px-3 py-2 backdrop-blur md:hidden">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" aria-label="Open menu"><Menu /></Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-64 p-0">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Nav me={me} onNavigate={() => setOpen(false)} />
          </SheetContent>
        </Sheet>
        <span className="font-semibold">Filipino Workers</span>
      </header>
      <main id="content" className="min-w-0 p-4 md:p-8">{children}</main>
    </div>
  );
}

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 tabIndex={-1} className="text-2xl font-semibold tracking-tight">{title}</h1>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </div>
  );
}
