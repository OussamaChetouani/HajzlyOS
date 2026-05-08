'use client'

import { useActionState, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createAppointment, type AppointmentFormState } from '@/app/actions/appointments'
import { Button } from '@/components/ui/button'

type Patient = { id: string; full_name: string; phone: string }
type Treatment = { id: string; name: string; duration_minutes: number }
type Practitioner = { id: string; name: string }

export function NewAppointmentForm({
  patients,
  treatments,
  practitioners,
}: {
  patients: Patient[]
  treatments: Treatment[]
  practitioners: Practitioner[]
}) {
  const router = useRouter()
  const [state, action, pending] = useActionState<AppointmentFormState, FormData>(
    createAppointment,
    null
  )
  const [isNewPatient, setIsNewPatient] = useState(false)

  return (
    <form action={action} className="flex flex-col gap-5">
      {/* Patient */}
      <fieldset className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Patient</label>
          <button
            type="button"
            onClick={() => setIsNewPatient((v) => !v)}
            className="text-xs text-blue-600 hover:underline dark:text-blue-400"
          >
            {isNewPatient ? 'Select existing' : '+ New patient'}
          </button>
        </div>

        {isNewPatient ? (
          <div className="flex flex-col gap-2">
            <input type="hidden" name="patient_id" value="__new__" />
            <input
              name="new_patient_name"
              placeholder="Full name"
              required
              className={inputClass}
            />
            <input
              name="new_patient_phone"
              placeholder="+212XXXXXXXXX"
              required
              className={inputClass}
            />
          </div>
        ) : (
          <select name="patient_id" required className={inputClass}>
            <option value="">Select a patient…</option>
            {patients.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} — {p.phone}
              </option>
            ))}
          </select>
        )}
      </fieldset>

      {/* Treatment */}
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Treatment</label>
        <select name="treatment_id" required className={inputClass}>
          <option value="">Select a treatment…</option>
          {treatments.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name} ({t.duration_minutes} min)
            </option>
          ))}
        </select>
      </div>

      {/* Practitioner */}
      {practitioners.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
            Practitioner <span className="font-normal text-zinc-400">(optional)</span>
          </label>
          <select name="practitioner_id" className={inputClass}>
            <option value="">Any</option>
            {practitioners.map((pr) => (
              <option key={pr.id} value={pr.id}>
                {pr.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Date & Time */}
      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Date</label>
          <input
            name="date"
            type="date"
            required
            min={new Date().toISOString().slice(0, 10)}
            className={inputClass}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Time</label>
          <input name="time" type="time" required className={inputClass} />
        </div>
      </div>

      {state?.error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600 dark:bg-red-950 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex gap-3 pt-1">
        <Button type="submit" disabled={pending} className="h-9">
          {pending ? 'Saving…' : 'Create appointment'}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-9"
          onClick={() => router.back()}
        >
          Cancel
        </Button>
      </div>
    </form>
  )
}

const inputClass =
  'h-9 w-full rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-900 outline-none focus:border-zinc-400 focus:ring-2 focus:ring-zinc-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 dark:focus:border-zinc-500 dark:focus:ring-zinc-700'
