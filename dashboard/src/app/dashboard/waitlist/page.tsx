import { createClient } from '@/lib/supabase/server'

const STATUS_COLORS: Record<string, string> = {
  'Waiting': 'bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  'Offered': 'bg-yellow-50 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
  'Accepted': 'bg-green-50 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  'Expired': 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
  'Removed': 'bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400',
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('fr-MA', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export default async function WaitlistPage() {
  const supabase = await createClient()

  const { data: entries, error } = await supabase
    .from('waitlist_entries')
    .select(`
      id,
      status,
      priority_score,
      offer_count,
      offer_expires_at,
      created_at,
      patients(full_name, phone),
      treatments(name)
    `)
    .order('priority_score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(200)

  if (error) {
    return (
      <div className="p-6 text-sm text-red-600">
        Failed to load waitlist: {error.message}
      </div>
    )
  }

  const waiting = entries?.filter((e) => e.status === 'Waiting').length ?? 0
  const offered = entries?.filter((e) => e.status === 'Offered').length ?? 0

  return (
    <div className="p-6">
      <div className="mb-6 flex items-end gap-6">
        <h1 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">Waitlist</h1>
        <div className="flex gap-4 text-sm text-zinc-500">
          <span><span className="font-medium text-zinc-900 dark:text-zinc-50">{waiting}</span> waiting</span>
          <span><span className="font-medium text-zinc-900 dark:text-zinc-50">{offered}</span> offered</span>
        </div>
      </div>

      {!entries?.length ? (
        <p className="text-sm text-zinc-500">Waitlist is empty.</p>
      ) : (
        <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800">
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Patient</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Treatment</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Status</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Priority</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Offers sent</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Offer expires</th>
                <th className="px-4 py-3 text-left font-medium text-zinc-500 dark:text-zinc-400">Added</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
              {entries.map((entry) => {
                const patient = entry.patients as unknown as { full_name: string; phone: string } | null
                const treatment = entry.treatments as unknown as { name: string } | null
                const colorClass = STATUS_COLORS[entry.status] ?? STATUS_COLORS['Waiting']

                return (
                  <tr key={entry.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">{patient?.full_name ?? '—'}</p>
                      <p className="text-xs text-zinc-400">{patient?.phone ?? ''}</p>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{treatment?.name ?? '—'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${colorClass}`}>
                        {entry.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{entry.priority_score}</td>
                    <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">{entry.offer_count}</td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {entry.offer_expires_at ? formatDate(entry.offer_expires_at) : '—'}
                    </td>
                    <td className="px-4 py-3 text-zinc-500 dark:text-zinc-400 whitespace-nowrap">
                      {formatDate(entry.created_at)}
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
