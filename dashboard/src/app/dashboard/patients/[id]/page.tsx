import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

const STATUS_COLORS: Record<string, string> = {
  'New':                   'bg-zinc-100 text-zinc-700',
  'Pending':               'bg-yellow-50 text-yellow-700',
  'Awaiting Confirmation': 'bg-blue-50 text-blue-700',
  'Confirmed':             'bg-green-50 text-green-700',
  'Cancelled':             'bg-red-50 text-red-600',
  'Reschedule Requested':  'bg-orange-50 text-orange-700',
  'No-show':               'bg-red-100 text-red-700',
}

const TIER_COLORS: Record<string, string> = {
  'VIP':      'bg-purple-50 text-purple-700',
  'Reliable': 'bg-green-50 text-green-700',
  'Standard': 'bg-zinc-100 text-zinc-700',
  'At-risk':  'bg-red-50 text-red-600',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('fr-MA', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  })
}

export default async function PatientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = await createClient()

  const { data: patient, error } = await supabase
    .from('patients')
    .select('id, full_name, phone, email, tier, no_show_count, has_active_appointment, created_at')
    .eq('id', id)
    .single()

  if (error || !patient) notFound()

  const { data: appointments } = await supabase
    .from('appointments')
    .select('id, status, appointment_datetime, source, treatments(name)')
    .eq('patient_id', id)
    .order('appointment_datetime', { ascending: false })

  const { data: waitlistEntries } = await supabase
    .from('waitlist_entries')
    .select('id, status, priority_score, created_at, treatments(name)')
    .eq('patient_id', id)
    .order('created_at', { ascending: false })

  const tierColor = TIER_COLORS[patient.tier] ?? TIER_COLORS['Standard']

  return (
    <div className="p-6">
      <Link
        href="/dashboard/patients"
        className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800"
      >
        ← Patients
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {/* Patient profile sidebar */}
        <div className="flex flex-col gap-4">
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h1 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">{patient.full_name}</h1>
                <p className="text-sm text-zinc-500">{patient.phone}</p>
              </div>
              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${tierColor}`}>
                {patient.tier}
              </span>
            </div>

            <dl className="flex flex-col gap-3 text-sm">
              {patient.email && (
                <div>
                  <dt className="text-zinc-500">Email</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.email}</dd>
                </div>
              )}
              <div>
                <dt className="text-zinc-500">No-shows</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.no_show_count}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Active appointment</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">
                  {patient.has_active_appointment ? 'Yes' : 'No'}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Patient since</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{formatDateTime(patient.created_at)}</dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Main column */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Appointments */}
          <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-center justify-between border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">
                Appointments
                {appointments?.length ? (
                  <span className="ml-1.5 text-zinc-300">({appointments.length})</span>
                ) : null}
              </p>
              <Link
                href={`/dashboard/appointments/new`}
                className="text-xs text-blue-600 hover:underline dark:text-blue-400"
              >
                + New
              </Link>
            </div>

            {!appointments?.length ? (
              <p className="px-5 py-4 text-sm text-zinc-400">No appointments yet.</p>
            ) : (
              <table className="w-full text-sm">
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {appointments.map((appt) => {
                    const treatment = appt.treatments as unknown as { name: string } | null
                    const colorClass = STATUS_COLORS[appt.status] ?? STATUS_COLORS['New']
                    return (
                      <tr key={appt.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <td className="px-5 py-3">
                          <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                            <p className="font-medium text-zinc-900 dark:text-zinc-50">{treatment?.name ?? '—'}</p>
                            <p className="text-xs text-zinc-400">{formatDateTime(appt.appointment_datetime)}</p>
                          </Link>
                        </td>
                        <td className="px-5 py-3 text-right">
                          <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
                              {appt.status}
                            </span>
                          </Link>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Waitlist */}
          {waitlistEntries && waitlistEntries.length > 0 && (
            <div className="rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
              <div className="border-b border-zinc-100 px-5 py-3 dark:border-zinc-800">
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Waitlist entries</p>
              </div>
              <table className="w-full text-sm">
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {waitlistEntries.map((entry) => {
                    const treatment = entry.treatments as unknown as { name: string } | null
                    return (
                      <tr key={entry.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                        <td className="px-5 py-3">
                          <p className="font-medium text-zinc-900 dark:text-zinc-50">{treatment?.name ?? '—'}</p>
                          <p className="text-xs text-zinc-400">{formatDateTime(entry.created_at)}</p>
                        </td>
                        <td className="px-5 py-3 text-right text-xs text-zinc-500">
                          {entry.status} · priority {entry.priority_score}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
