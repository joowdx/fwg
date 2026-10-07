import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router';
import { Toaster } from '@/admin/components/ui/sonner';
import { TooltipProvider } from '@/admin/components/ui/tooltip';
import { authClient, type Me } from '@/admin/lib/auth-client';
import Shell from '@/admin/components/Shell';
import Login from '@/admin/pages/auth/Login';
import Forgot from '@/admin/pages/auth/Forgot';
import SetPassword from '@/admin/pages/auth/SetPassword';

// Pages load on first visit so the calendar and editors don't weigh down sign-in.
const Dashboard = lazy(() => import('@/admin/pages/Dashboard'));
const Bookings = lazy(() => import('@/admin/pages/Bookings'));
const BookingDetail = lazy(() => import('@/admin/pages/BookingDetail'));
const Calendar = lazy(() => import('@/admin/pages/Calendar'));
const Staff = lazy(() => import('@/admin/pages/Staff'));
const Faqs = lazy(() => import('@/admin/pages/Faqs'));
const Posts = lazy(() => import('@/admin/pages/Posts'));
const Reviews = lazy(() => import('@/admin/pages/Reviews'));
const PostEdit = lazy(() => import('@/admin/pages/PostEdit'));
const Services = lazy(() => import('@/admin/pages/Services'));
const Settings = lazy(() => import('@/admin/pages/Settings'));
const ServiceEdit = lazy(() => import('@/admin/pages/ServiceEdit'));
const MySchedule = lazy(() => import('@/admin/pages/MySchedule'));
const JobDetail = lazy(() => import('@/admin/pages/JobDetail'));
const Profile = lazy(() => import('@/admin/pages/Profile'));

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: (n, err) => n < 2 && !(err as { status?: number }).status, refetchOnWindowFocus: true } },
});

function Guard({ children, admin }: { children: (me: Me) => ReactNode; admin?: boolean }) {
  const { data, isPending, refetch } = authClient.useSession();
  const location = useLocation();
  useEffect(() => {
    const onOut = () => void refetch();
    window.addEventListener('fw:signed-out', onOut);
    return () => window.removeEventListener('fw:signed-out', onOut);
  }, [refetch]);

  if (isPending) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;
  if (!data) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  const me = data.user as unknown as Me;
  if (admin && me.role !== 'admin') return <Navigate to="/" replace />;
  return <Shell me={me}><Suspense fallback={<p className="text-muted-foreground">Loading…</p>}>{children(me)}</Suspense></Shell>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <BrowserRouter basename="/admin">
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route path="/forgot" element={<Forgot />} />
            <Route path="/set-password" element={<SetPassword />} />
            <Route path="/" element={<Guard>{(me) => (me.role === 'admin' ? <Dashboard /> : <MySchedule me={me} />)}</Guard>} />
            <Route path="/schedule" element={<Guard>{(me) => <MySchedule me={me} />}</Guard>} />
            <Route path="/jobs/:id" element={<Guard>{() => <JobDetail />}</Guard>} />
            <Route path="/profile" element={<Guard>{(me) => <Profile me={me} />}</Guard>} />
            <Route path="/bookings" element={<Guard admin>{() => <Bookings />}</Guard>} />
            <Route path="/bookings/:id" element={<Guard admin>{() => <BookingDetail />}</Guard>} />
            <Route path="/calendar" element={<Guard admin>{() => <Calendar />}</Guard>} />
            <Route path="/staff" element={<Guard admin>{(me) => <Staff me={me} />}</Guard>} />
            <Route path="/services" element={<Guard admin>{() => <Services />}</Guard>} />
            <Route path="/services/:id" element={<Guard admin>{() => <ServiceEdit />}</Guard>} />
            <Route path="/reviews" element={<Guard admin>{() => <Reviews />}</Guard>} />
            <Route path="/faqs" element={<Guard admin>{() => <Faqs />}</Guard>} />
            <Route path="/posts" element={<Guard admin>{() => <Posts />}</Guard>} />
            <Route path="/posts/:id" element={<Guard admin>{() => <PostEdit />}</Guard>} />
            <Route path="/settings" element={<Guard admin>{() => <Settings />}</Guard>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster position="top-center" />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
