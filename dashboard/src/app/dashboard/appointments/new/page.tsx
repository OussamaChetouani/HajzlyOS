import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSession, canCreateAppointment } from '@/lib/dal'
import { NewAppointmentForm } from './form'

export default async function NewAppointmentPage() {
  const session = await getSession()

  if (!canCreateAppointment(session.role)) redirect('/dashboard/appointments')

  const supabase = await createClient()

  const [
    { data: patients },
    { data: treatments },
    { data: practitioners },
  ] = await Promise.all([
    supabase.from('patients').select('id, full_name, phone').order('full_name'),
    supabase.from('treatments').select('id, name, duration_minutes').eq('active', true).order('name'),
    supabase.from('practitioners').select('id, name').eq('active', true).order('name'),
  ])

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        New Appointment
      </h1>
      <div className="max-w-lg rounded-xl border border-zinc-200 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900">
        <NewAppointmentForm
          patients={patients ?? []}
          treatments={treatments ?? []}
          practitioners={practitioners ?? []}
        />
      </div>
    </div>
  )
}
