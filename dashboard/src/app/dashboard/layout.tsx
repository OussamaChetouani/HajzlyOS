import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/actions/auth'
import { Button } from '@/components/ui/button'
import { SidebarNav } from './nav'

const ROLE_LABELS: Record<string, string> = {
  agency_admin: 'Admin',
  receptionist: 'Receptionist',
  dentist: 'Dentist',
}

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: clinicUser } = await supabase
    .from('clinic_users')
    .select('role, clinics(name)')
    .eq('user_id', user.id)
    .single()

  const clinicName = (clinicUser?.clinics as unknown as { name: string } | null)?.name ?? 'HajzlyOS'
  const role = clinicUser?.role ?? ''

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-zinc-200 bg-white px-6 dark:border-zinc-800 dark:bg-zinc-900">
        <span className="font-semibold text-zinc-900 dark:text-zinc-50">{clinicName}</span>
        <div className="flex items-center gap-3">
          <span className="text-sm text-zinc-500">{user.email}</span>
          {role && (
            <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-medium text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400">
              {ROLE_LABELS[role] ?? role}
            </span>
          )}
          <form action={logout}>
            <Button variant="outline" size="sm" type="submit">Sign out</Button>
          </form>
        </div>
      </header>

      <div className="flex flex-1">
        <aside className="w-52 shrink-0 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <SidebarNav />
        </aside>
        <main className="flex flex-1 flex-col bg-zinc-50 dark:bg-zinc-950">
          {children}
        </main>
      </div>
    </div>
  )
}
