import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type Role = 'receptionist' | 'dentist' | 'agency_admin'

export type Session = {
  userId: string
  email: string
  clinicId: string
  role: Role
}

export async function getSession(): Promise<Session> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: clinicUser } = await supabase
    .from('clinic_users')
    .select('clinic_id, role')
    .eq('user_id', user.id)
    .single()

  if (!clinicUser) redirect('/login')

  return {
    userId: user.id,
    email: user.email ?? '',
    clinicId: clinicUser.clinic_id,
    role: clinicUser.role as Role,
  }
}

// Transitions each role is allowed to trigger
export const TRANSITIONS_BY_ROLE: Record<Role, Record<string, string[]>> = {
  agency_admin: {
    'New':                   ['Pending', 'Cancelled'],
    'Pending':               ['Awaiting Confirmation', 'Cancelled'],
    'Awaiting Confirmation': ['Confirmed', 'Cancelled', 'Reschedule Requested'],
    'Confirmed':             ['No-show', 'Cancelled'],
    'Reschedule Requested':  ['Confirmed', 'Cancelled'],
    'Cancelled':             [],
    'No-show':               [],
  },
  receptionist: {
    'New':                   ['Pending', 'Cancelled'],
    'Pending':               ['Awaiting Confirmation', 'Cancelled'],
    'Awaiting Confirmation': ['Confirmed', 'Cancelled', 'Reschedule Requested'],
    'Confirmed':             ['No-show', 'Cancelled'],
    'Reschedule Requested':  ['Confirmed', 'Cancelled'],
    'Cancelled':             [],
    'No-show':               [],
  },
  dentist: {
    'New':                   [],
    'Pending':               [],
    'Awaiting Confirmation': [],
    'Confirmed':             ['No-show'],
    'Reschedule Requested':  [],
    'Cancelled':             [],
    'No-show':               [],
  },
}

export function canCreateAppointment(role: Role) {
  return role === 'receptionist' || role === 'agency_admin'
}

export function canSeeRevenue(role: Role) {
  return role === 'dentist' || role === 'agency_admin'
}
