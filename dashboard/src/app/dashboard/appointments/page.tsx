import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getSession, canCreateAppointment } from '@/lib/dal'

const STATUS_COLORS: Record<string, string> = {
  'New': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  'Pending': 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  'Awaiting Confirmation': 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  'Confirmed': 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'Cancelled': 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400',
  'Reschedule Requested': 'bg-orange-50 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  'No-show': 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('fr-MA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default async function AppointmentsPage() {
  const [session, supabase] = await Promise.all([getSession(), createClient()])

  const { data: appointments, error } = await supabase
    .from('appointments')
    .select(`
      id,
      status,
      appointment_datetime,
      source,
      patients(full_name, phone),
      treatments(name)
    `)
    .order('appointment_datetime', { ascending: false })
    .limit(100)

  if (error) {
    return (
      <div className="p-6 text-sm text-red-600">
        Failed to load appointments: {error.message}
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Appointments</h1>
        {canCreateAppointment(session.role) && (
          <Link
            href="/dashboard/appointments/new"
            className="inline-flex h-8 items-center rounded-lg bg-zinc-900 px-3 text-sm font-medium text-white transition-colors hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            + New appointment
          </Link>
        )}
      </div>

      {!appointments?.length ? (
        <p className="text-sm text-zinc-500">No appointments yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Patient</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Treatment</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Date & Time</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {appointments.map((appt) => {
                const patient = (appt.patients as unknown as { full_name: string; phone: string } | null)
                const treatment = (appt.treatments as unknown as { name: string } | null)
                const colorClass = STATUS_COLORS[appt.status] ?? STATUS_COLORS['New']

                return (
                  <tr
                    key={appt.id}
                    className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50"
                  >
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                        <p className="font-medium text-zinc-900 dark:text-zinc-50">{patient?.full_name ?? '—'}</p>
                        <p className="text-xs text-zinc-400">{patient?.phone ?? ''}</p>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                      <Link href={`/dashboard/appointments/${appt.id}`} className="block">{treatment?.name ?? '—'}</Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300 whitespace-nowrap">
                      <Link href={`/dashboard/appointments/${appt.id}`} className="block">{formatDateTime(appt.appointment_datetime)}</Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                        <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
                          {appt.status}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 capitalize">
                      <Link href={`/dashboard/appointments/${appt.id}`} className="block">{appt.source}</Link>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
