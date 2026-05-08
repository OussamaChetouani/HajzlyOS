import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'
import { getSession, canSeeRevenue } from '@/lib/dal'

const STATUS_COLORS: Record<string, string> = {
  'New':                   'bg-zinc-100 text-zinc-700',
  'Pending':               'bg-yellow-50 text-yellow-700',
  'Awaiting Confirmation': 'bg-blue-50 text-blue-700',
  'Confirmed':             'bg-green-50 text-green-700',
  'Cancelled':             'bg-red-50 text-red-600',
  'Reschedule Requested':  'bg-orange-50 text-orange-700',
  'No-show':               'bg-red-100 text-red-700',
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString('fr-MA', { hour: '2-digit', minute: '2-digit' })
}

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('fr-MA', { style: 'currency', currency: 'MAD' }).format(amount)
}

export default async function DashboardPage() {
  const [session, supabase] = await Promise.all([getSession(), createClient()])

  const todayStart = new Date().toISOString().slice(0, 10)
  const tomorrowStart = new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString()

  const [
    { count: totalAppointments },
    { count: waitlistCount },
    { count: patientCount },
    { data: todayAppts },
  ] = await Promise.all([
    supabase.from('appointments').select('*', { count: 'exact', head: true }),
    supabase.from('waitlist_entries').select('*', { count: 'exact', head: true }).eq('status', 'Waiting'),
    supabase.from('patients').select('*', { count: 'exact', head: true }),
    supabase
      .from('appointments')
      .select('id, status, appointment_datetime, patients(full_name), treatments(name, price)')
      .gte('appointment_datetime', todayStart)
      .lt('appointment_datetime', tomorrowStart)
      .order('appointment_datetime'),
  ])

  // Revenue — only fetched if role allows
  let todayRevenue: number | null = null
  let monthRevenue: number | null = null

  if (canSeeRevenue(session.role)) {
    const { data: monthAppts } = await supabase
      .from('appointments')
      .select('treatments(price), status')
      .gte('appointment_datetime', monthStart)
      .in('status', ['Confirmed', 'No-show'])

    todayRevenue = (todayAppts ?? [])
      .filter((a) => a.status === 'Confirmed' || a.status === 'No-show')
      .reduce((sum, a) => {
        const price = (a.treatments as unknown as { price: number | null } | null)?.price ?? 0
        return sum + price
      }, 0)

    monthRevenue = (monthAppts ?? []).reduce((sum, a) => {
      const price = (a.treatments as unknown as { price: number | null } | null)?.price ?? 0
      return sum + price
    }, 0)
  }

  const stats = [
    { label: "Today's appointments", value: todayAppts?.length ?? 0 },
    { label: 'Total appointments', value: totalAppointments ?? 0 },
    { label: 'Patients', value: patientCount ?? 0 },
    { label: 'Waitlist', value: waitlistCount ?? 0 },
  ]

  return (
    <div className="p-6 flex flex-col gap-8">
      <div>
        <h1 className="mb-6 text-xl font-semibold text-zinc-900 dark:text-zinc-50">Overview</h1>

        {/* Stat cards */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {stats.map(({ label, value }) => (
            <div
              key={label}
              className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
              <p className="mt-1 text-3xl font-semibold text-zinc-900 dark:text-zinc-50">{value}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Revenue — dentist + agency_admin only */}
      {canSeeRevenue(session.role) && (
        <div>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-400">Revenue</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">Today</p>
              <p className="mt-1 text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(todayRevenue ?? 0)}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">Confirmed + No-show</p>
            </div>
            <div className="rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900">
              <p className="text-sm text-zinc-500">This month</p>
              <p className="mt-1 text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
                {formatCurrency(monthRevenue ?? 0)}
              </p>
              <p className="mt-0.5 text-xs text-zinc-400">Confirmed + No-show</p>
            </div>
          </div>
        </div>
      )}

      {/* Today's appointments list */}
      <div>
        <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-zinc-400">
          Today's schedule
        </h2>

        {!todayAppts?.length ? (
          <p className="text-sm text-zinc-500">No appointments today.</p>
        ) : (
          <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {todayAppts.map((appt) => {
                  const patient = appt.patients as unknown as { full_name: string } | null
                  const treatment = appt.treatments as unknown as { name: string; price: number | null } | null
                  const colorClass = STATUS_COLORS[appt.status] ?? STATUS_COLORS['New']

                  return (
                    <tr key={appt.id} className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                      <td className="w-20 px-4 py-3 tabular-nums text-zinc-500">
                        <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                          {formatTime(appt.appointment_datetime)}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                          <p className="font-medium text-zinc-900 dark:text-zinc-50">{patient?.full_name ?? '—'}</p>
                          <p className="text-xs text-zinc-400">{treatment?.name ?? '—'}</p>
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                          <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
                            {appt.status}
                          </span>
                        </Link>
                      </td>
                      {canSeeRevenue(session.role) && (
                        <td className="px-4 py-3 text-right text-sm text-zinc-500">
                          <Link href={`/dashboard/appointments/${appt.id}`} className="block">
                            {treatment?.price != null ? formatCurrency(treatment.price) : '—'}
                          </Link>
                        </td>
                      )}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
