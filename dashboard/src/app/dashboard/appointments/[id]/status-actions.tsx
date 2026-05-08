'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { updateAppointmentStatus } from '@/app/actions/appointments'

const ACTION_LABELS: Record<string, { label: string; style: string }> = {
  'Pending':               { label: 'Mark Pending',        style: 'border-zinc-300 text-zinc-700 hover:bg-zinc-50' },
  'Awaiting Confirmation': { label: 'Request Confirmation', style: 'border-blue-300 text-blue-700 hover:bg-blue-50' },
  'Confirmed':             { label: 'Confirm',              style: 'border-green-300 text-green-700 hover:bg-green-50' },
  'Reschedule Requested':  { label: 'Mark Reschedule',      style: 'border-orange-300 text-orange-700 hover:bg-orange-50' },
  'No-show':               { label: 'Mark No-show',         style: 'border-red-300 text-red-600 hover:bg-red-50' },
  'Cancelled':             { label: 'Cancel',               style: 'border-red-300 text-red-600 hover:bg-red-50' },
}

export function StatusActions({
  appointmentId,
  allowedTransitions,
}: {
  appointmentId: string
  allowedTransitions: string[]
}) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  if (!allowedTransitions.length) return null

  function handleClick(newStatus: string) {
    startTransition(async () => {
      const result = await updateAppointmentStatus(appointmentId, newStatus)
      if (result.error) {
        alert(result.error)
      } else {
        router.refresh()
      }
    })
  }

  return (
    <div className="flex flex-wrap gap-2">
      {allowedTransitions.map((status) => {
        const action = ACTION_LABELS[status]
        if (!action) return null
        return (
          <button
            key={status}
            onClick={() => handleClick(status)}
            disabled={isPending}
            className={`inline-flex h-8 items-center rounded-lg border px-3 text-sm font-medium transition-colors disabled:opacity-50 ${action.style}`}
          >
            {action.label}
          </button>
        )
      })}
    </div>
  )
}
