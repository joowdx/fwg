import { useQuery } from '@tanstack/react-query';
import { api } from './api';
import type { ServiceOption, StaffMember } from './types';

export const useStaff = (enabled = true) =>
  useQuery({ queryKey: ['staff'], queryFn: () => api<StaffMember[]>('/admin/staff'), enabled, staleTime: 60_000 });

export const useServices = () =>
  useQuery({ queryKey: ['services', 'options'], queryFn: () => api<ServiceOption[]>('/admin/services'), staleTime: 5 * 60_000 });
