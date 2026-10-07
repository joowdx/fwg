export const STATUSES = ['pending', 'confirmed', 'completed', 'cancelled'] as const;
export type Status = (typeof STATUSES)[number];
export const TIME_WINDOWS = { morning: 'Morning (8–12)', afternoon: 'Afternoon (12–17)', evening: 'Evening (17–20)', flexible: 'Any time' } as const;
export type TimeWindow = keyof typeof TIME_WINDOWS;

export interface Booking {
  id: string;
  ref: string;
  status: Status;
  serviceId: string | null;
  serviceName: string | null;
  customerName: string;
  customerEmail: string | null;
  customerPhone: string;
  address: string;
  area: string | null;
  notes: string | null;
  preferredDate: string;
  timeWindow: TimeWindow;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  adminNotes?: string | null;
  source: string;
  createdAt: string;
  updatedAt: string;
  staffIds: string[];
}

export interface BookingEvent {
  id: string;
  type: 'created' | 'status' | 'scheduled' | 'assigned' | 'edited' | string;
  data: Record<string, unknown> | null;
  createdAt: string;
  actorName: string | null;
}

export interface StaffMember {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  color: string | null;
  role: 'admin' | 'staff';
  active: boolean;
  hasPassword: boolean;
  createdAt: string;
}

export interface ServiceOption { id: string; title: string; active: boolean; durationMin: number | null }

export interface Service {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  image: string | null;
  imageAlt: string | null;
  featured: boolean;
  active: boolean;
  durationMin: number | null;
  sort: number;
  photos: { url: string; alt: string | null }[];
}
