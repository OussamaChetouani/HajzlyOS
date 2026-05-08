'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { createClient } from '@/lib/supabase/server'
import { getSession, canCreateAppointment, TRANSITIONS_BY_ROLE } from '@/lib/dal'

export type AppointmentFormState = {
  error?: string
} | null

export async function createAppointment(
  _prev: AppointmentFormState,
  formData: FormData
): Promise<AppointmentFormState> {
  const session = await getSession()

  if (!canCreateAppointment(session.role)) {
    return { error: 'Your role does not have permission to create appointments' }
  }

  const supabase = await createClient()
  const clinic_id = session.clinicId

  let patient_id = formData.get('patient_id') as string

  if (patient_id === '__new__') {
    const full_name = (formData.get('new_patient_name') as string)?.trim()
    const phone = (formData.get('new_patient_phone') as string)?.trim()

    if (!full_name || !phone) {
      return { error: 'Patient name and phone are required' }
    }

    const { data: newPatient, error: patientError } = await supabase
      .from('patients')
      .insert({ clinic_id, full_name, phone })
      .select('id')
      .single()

    if (patientError) {
      if (patientError.code === '23505') return { error: 'A patient with that phone number already exists' }
      return { error: patientError.message }
    }

    patient_id = newPatient.id
  }

  const treatment_id = formData.get('treatment_id') as string
  const practitioner_id = (formData.get('practitioner_id') as string) || null
  const date = formData.get('date') as string
  const time = formData.get('time') as string

  if (!patient_id || !treatment_id || !date || !time) {
    return { error: 'Patient, treatment, date and time are all required' }
  }

  const appointment_datetime = new Date(`${date}T${time}:00`).toISOString()

  const { error } = await supabase.from('appointments').insert({
    clinic_id,
    patient_id,
    treatment_id,
    practitioner_id: practitioner_id || null,
    appointment_datetime,
    status: 'New',
    source: 'receptionist',
  })

  if (error) return { error: error.message }

  revalidatePath('/dashboard/appointments')
  redirect('/dashboard/appointments')
}

export async function updateAppointmentStatus(
  appointmentId: string,
  newStatus: string
): Promise<{ error?: string }> {
  const session = await getSession()
  const supabase = await createClient()

  const { data: appt, error: fetchError } = await supabase
    .from('appointments')
    .select('id, status, clinic_id')
    .eq('id', appointmentId)
    .single()

  if (fetchError || !appt) return { error: 'Appointment not found' }

  const allowed = TRANSITIONS_BY_ROLE[session.role][appt.status] ?? []
  if (!allowed.includes(newStatus)) {
    return { error: `Your role cannot perform this transition` }
  }

  const { error: updateError } = await supabase
    .from('appointments')
    .update({ status: newStatus })
    .eq('id', appointmentId)

  if (updateError) return { error: updateError.message }

  await supabase.from('status_log').insert({
    clinic_id: appt.clinic_id,
    appointment_id: appointmentId,
    from_status: appt.status,
    to_status: newStatus,
    triggered_by: session.userId,
  })

  revalidatePath(`/dashboard/appointments/${appointmentId}`)
  revalidatePath('/dashboard/appointments')
  return {}
}
