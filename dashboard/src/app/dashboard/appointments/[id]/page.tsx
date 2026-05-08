import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getSession, TRANSITIONS_BY_ROLE } from '@/lib/dal'
import { StatusActions } from './status-actions'

const STATUS_COLORS: Record<string, string> = {
  'New':                   'bg-zinc-100 text-zinc-700',
  'Pending':               'bg-yellow-50 text-yellow-700',
  'Awaiting Confirmation': 'bg-blue-50 text-blue-700',
  'Confirmed':             'bg-green-50 text-green-700',
  'Cancelled':             'bg-red-50 text-red-600',
  'Reschedule Requested':  'bg-orange-50 text-orange-700',
  'No-show':               'bg-red-100 text-red-700',
}

function formatDateTime(iso: string) {
  return new Date(iso).toLocaleString('fr-MA', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function formatShort(iso: string) {
  return new Date(iso).toLocaleString('fr-MA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default async function AppointmentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const [session, supabase] = await Promise.all([getSession(), createClient()])

  const { data: appt, error } = await supabase
    .from('appointments')
    .select(`
      id, status, appointment_datetime, source,
      reminder_24h_sent, confirmation_requested, confirmation_timestamp,
      checked_in, cancellation_reason, created_at, updated_at,
      patients(id, full_name, phone, email, tier, no_show_count),
      treatments(name, duration_minutes),
      practitioners(name)
    `)
    .eq('id', id)
    .single()

  if (error || !appt) notFound()

  const { data: logs } = await supabase
    .from('status_log')
    .select('id, from_status, to_status, triggered_by, created_at')
    .eq('appointment_id', id)
    .order('created_at', { ascending: false })

  const patient = appt.patients as unknown as {
    id: string; full_name: string; phone: string
    email: string | null; tier: string; no_show_count: number
  } | null
  const treatment = appt.treatments as unknown as { name: string; duration_minutes: number } | null
  const practitioner = appt.practitioners as unknown as { name: string } | null

  const colorClass = STATUS_COLORS[appt.status] ?? STATUS_COLORS['New']
  const allowedTransitions = TRANSITIONS_BY_ROLE[session.role][appt.status] ?? []

  return (
    <div className="p-6">
      {/* Back link */}
      <Link
        href="/dashboard/appointments"
        className="mb-4 inline-flex items-center gap-1 text-sm text-zinc-500 hover:text-zinc-800"
      >
        ← Appointments
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Header card */}
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">Appointment</p>
                <h1 className="mt-1 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {treatment?.name ?? '—'}
                </h1>
                <p className="mt-0.5 text-sm text-zinc-500">{formatDateTime(appt.appointment_datetime)}</p>
                {treatment?.duration_minutes && (
                  <p className="mt-0.5 text-xs text-zinc-400">{treatment.duration_minutes} min</p>
                )}
              </div>
              <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${colorClass}`}>
                {appt.status}
              </span>
            </div>

            {allowedTransitions.length > 0 && (
              <div className="mt-5 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <p className="mb-2 text-xs font-medium text-zinc-400">ACTIONS</p>
                <StatusActions
                  appointmentId={appt.id}
                  allowedTransitions={allowedTransitions}
                />
              </div>
            )}
          </div>

          {/* Details card */}
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-400">Details</p>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
              <div>
                <dt className="text-zinc-500">Practitioner</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{practitioner?.name ?? 'Any'}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Source</dt>
                <dd className="font-medium capitalize text-zinc-900 dark:text-zinc-50">{appt.source}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">24h reminder</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{appt.reminder_24h_sent ? 'Sent' : 'Not sent'}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Confirmation requested</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{appt.confirmation_requested ? 'Yes' : 'No'}</dd>
              </div>
              {appt.confirmation_timestamp && (
                <div>
                  <dt className="text-zinc-500">Confirmed at</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{formatShort(appt.confirmation_timestamp)}</dd>
                </div>
              )}
              {appt.cancellation_reason && (
                <div className="col-span-2">
                  <dt className="text-zinc-500">Cancellation reason</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{appt.cancellation_reason}</dd>
                </div>
              )}
              <div>
                <dt className="text-zinc-500">Created</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{formatShort(appt.created_at)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Last updated</dt>
                <dd className="font-medium text-zinc-900 dark:text-zinc-50">{formatShort(appt.updated_at)}</dd>
              </div>
            </dl>
          </div>

          {/* Status history */}
          {logs && logs.length > 0 && (
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-400">Status history</p>
              <ol className="flex flex-col gap-2">
                {logs.map((log) => (
                  <li key={log.id} className="flex items-center gap-2 text-sm">
                    <span className="text-zinc-400 tabular-nums">{formatShort(log.created_at)}</span>
                    <span className="text-zinc-300 dark:text-zinc-600">·</span>
                    <span className="text-zinc-500">{log.from_status ?? '—'}</span>
                    <span className="text-zinc-400">→</span>
                    <span className="font-medium text-zinc-900 dark:text-zinc-50">{log.to_status}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Patient sidebar */}
        <div>
          <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="mb-3 text-xs font-medium uppercase tracking-wide text-zinc-400">Patient</p>
            {patient ? (
              <dl className="flex flex-col gap-3 text-sm">
                <div>
                  <dt className="text-zinc-500">Name</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.full_name}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">Phone</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.phone}</dd>
                </div>
                {patient.email && (
                  <div>
                    <dt className="text-zinc-500">Email</dt>
                    <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.email}</dd>
                  </div>
                )}
                <div>
                  <dt className="text-zinc-500">Tier</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.tier}</dd>
                </div>
                <div>
                  <dt className="text-zinc-500">No-shows</dt>
                  <dd className="font-medium text-zinc-900 dark:text-zinc-50">{patient.no_show_count}</dd>
                </div>
              </dl>
            ) : (
              <p className="text-sm text-zinc-400">Patient not found</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
