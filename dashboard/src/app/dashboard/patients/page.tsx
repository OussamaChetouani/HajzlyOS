import Link from 'next/link'
import { createClient } from '@/lib/supabase/server'

const TIER_COLORS: Record<string, string> = {
  'VIP': 'bg-purple-50 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  'Reliable': 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'Standard': 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300',
  'At-risk': 'bg-red-50 text-red-600 dark:bg-red-900/30 dark:text-red-400',
}

export default async function PatientsPage() {
  const supabase = await createClient()

  const { data: patients, error } = await supabase
    .from('patients')
    .select('id, full_name, phone, email, tier, no_show_count, has_active_appointment, created_at')
    .order('created_at', { ascending: false })
    .limit(200)

  if (error) {
    return (
      <div className="p-6 text-sm text-red-600">
        Failed to load patients: {error.message}
      </div>
    )
  }

  return (
    <div className="p-6">
      <h1 className="mb-6 text-xl font-semibold text-zinc-900 dark:text-zinc-50">
        Patients
        {patients?.length ? (
          <span className="ml-2 text-base font-normal text-zinc-400">({patients.length})</span>
        ) : null}
      </h1>

      {!patients?.length ? (
        <p className="text-sm text-zinc-500">No patients yet.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Name</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Phone</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Email</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Tier</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">No-shows</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Active appt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {patients.map((p) => (
                <tr key={p.id} className="cursor-pointer hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/patients/${p.id}`} className="block font-medium text-zinc-900 dark:text-zinc-50">{p.full_name}</Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                    <Link href={`/dashboard/patients/${p.id}`} className="block">{p.phone}</Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400">
                    <Link href={`/dashboard/patients/${p.id}`} className="block">{p.email ?? '—'}</Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/patients/${p.id}`} className="block">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${TIER_COLORS[p.tier] ?? TIER_COLORS['Standard']}`}>
                        {p.tier}
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                    <Link href={`/dashboard/patients/${p.id}`} className="block">{p.no_show_count}</Link>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/patients/${p.id}`} className="block">
                      {p.has_active_appointment ? (
                        <span className="inline-block rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 dark:bg-green-900/30 dark:text-green-400">Yes</span>
                      ) : (
                        <span className="text-zinc-400">—</span>
                      )}
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
