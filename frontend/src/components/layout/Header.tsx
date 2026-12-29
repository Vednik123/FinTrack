import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  User,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/hooks/useAuth'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, formatDateTime, initialsOf } from '@/lib/utils'

interface PageMeta {
  section: string
  title: string
}

const PAGE_META: Record<string, PageMeta> = {
  '/dashboard': { section: 'Overview', title: 'Dashboard' },
  '/transactions': { section: 'Transactions', title: 'All Transactions' },
  '/upload': { section: 'Transactions', title: 'Upload Files' },
  '/reconciliation': { section: 'Transactions', title: 'Reconciliation' },
  '/discrepancies': { section: 'Transactions', title: 'Discrepancies' },
  '/reports': { section: 'Reporting', title: 'Reports' },
  '/jobs': { section: 'System', title: 'Processing Jobs' },
  '/settings': { section: 'System', title: 'Settings' },
}

interface HeaderProps {
  sidebarCollapsed: boolean
  onToggleSidebar: () => void
  onOpenMobileNav: () => void
  onOpenSearch: () => void
}

export function Header({ sidebarCollapsed, onToggleSidebar, onOpenMobileNav, onOpenSearch }: HeaderProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const { settings, jobs, discrepancies } = useWorkspace()
  const [readNotificationIds, setReadNotificationIds] = useState<string[]>([])

  const meta = PAGE_META[location.pathname] ?? { section: 'Workspace', title: 'FinTrack' }
  const profile = settings.profile
  const notifications = useMemo(() => {
    const events = [
      ...jobs
        .filter((job) => job.status === 'FAILED' && settings.notifications.processingFailures)
        .map((job) => ({
          id: `job-${job.id}`,
          title: 'Processing job failed',
          detail: `${job.id} · ${job.errorDetails ?? job.sourceFile}`,
          date: job.completedAt ?? job.startedAt,
        })),
      ...jobs
        .filter((job) => job.status === 'COMPLETED' && settings.notifications.reconciliationCompleted)
        .map((job) => ({
          id: `job-${job.id}`,
          title: 'Reconciliation completed',
          detail: `${job.id} · ${job.recordsProcessed} records processed`,
          date: job.completedAt ?? job.startedAt,
        })),
      ...discrepancies
        .filter((item) => item.status !== 'RESOLVED')
        .map((item) => ({
          id: `discrepancy-${item.id}`,
          title: 'Discrepancy needs review',
          detail: `${item.id} · ${item.accountId} · ${item.type.replace(/_/g, ' ').toLowerCase()}`,
          date: item.createdDate,
        })),
    ]
    return events
      .sort((left, right) => right.date.localeCompare(left.date))
      .slice(0, 8)
      .map((event) => ({
        ...event,
        time: formatDateTime(event.date),
        unread: !readNotificationIds.includes(event.id),
      }))
  }, [jobs, discrepancies, settings.notifications, readNotificationIds])
  const unreadCount = useMemo(() => notifications.filter((item) => item.unread).length, [notifications])

  const markAllRead = () => {
    setReadNotificationIds((previous) => [
      ...new Set([...previous, ...notifications.map((item) => item.id)]),
    ])
  }

  const markRead = (id: string) => {
    setReadNotificationIds((previous) => previous.includes(id) ? previous : [...previous, id])
  }

  const handleSignOut = async () => {
    try {
      await signOut()
      toast('Signed out', { description: 'Sign in again whenever you need the workspace.' })
    } catch (error) {
      toast.error('Could not revoke the server session', {
        description: error instanceof Error ? error.message : 'The local session was cleared.',
      })
    } finally {
      navigate('/login', { replace: true })
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card px-4 sm:gap-3 lg:px-6">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="lg:hidden"
        onClick={onOpenMobileNav}
        aria-label="Open navigation"
      >
        <Menu className="size-[18px]" />
      </Button>

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="hidden text-[#6b7688] lg:inline-flex"
        onClick={onToggleSidebar}
        aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        aria-pressed={sidebarCollapsed}
      >
        {sidebarCollapsed ? <PanelLeftOpen className="size-[18px]" /> : <PanelLeftClose className="size-[18px]" />}
      </Button>

      <div className="ml-1 min-w-0 lg:ml-0">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-[11.5px] leading-4 text-muted-foreground">
          <Link to="/dashboard" className="transition-colors hover:text-foreground">
            FinTrack
          </Link>
          <ChevronRight className="size-3 text-faint-foreground" aria-hidden="true" />
          <span>{meta.section}</span>
        </nav>
        <p className="mt-0.5 truncate text-[13.5px] font-semibold leading-5 text-foreground">{meta.title}</p>
      </div>

      <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenSearch}
          className="hidden h-9 w-[210px] items-center gap-2 rounded-lg border border-input bg-card px-3 text-left text-[13px] text-faint-foreground outline-none transition-colors hover:bg-accent focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20 md:flex xl:w-[250px]"
          aria-label="Search FinTrack"
        >
          <Search className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="flex-1 truncate">Search transactions, runs…</span>
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-sans text-[10.5px] font-medium leading-none text-muted-foreground">
            ⌘K
          </kbd>
        </button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenSearch}
          aria-label="Search FinTrack"
        >
          <Search className="size-[18px]" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="relative flex size-9 items-center justify-center rounded-lg text-muted-foreground outline-none transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
              aria-label={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
            >
              <Bell className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="absolute right-2 top-2 size-2 rounded-full bg-danger ring-2 ring-card" aria-hidden="true" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[336px] p-0">
            <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
              <span className="text-[13px] font-semibold text-foreground">Notifications</span>
              <button
                type="button"
                onClick={markAllRead}
                disabled={unreadCount === 0}
                className="text-[12px] font-medium text-primary outline-none hover:underline disabled:cursor-default disabled:text-faint-foreground disabled:no-underline"
              >
                Mark all as read
              </button>
            </div>
            <ul className="max-h-[320px] overflow-y-auto py-1">
              {notifications.length === 0 ? (
                <li className="px-3.5 py-8 text-center text-[12.5px] text-muted-foreground">
                  No recent workspace events.
                </li>
              ) : notifications.map((notification) => (
                <li key={notification.id}>
                  <button
                    type="button"
                    onClick={() => markRead(notification.id)}
                    className={cn(
                      'flex w-full items-start gap-2.5 px-3.5 py-2.5 text-left outline-none transition-colors hover:bg-accent focus-visible:bg-accent',
                      notification.unread && 'bg-primary-soft/40',
                    )}
                  >
                    <span className="mt-1.5 flex size-4 shrink-0 items-center justify-center">
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          notification.unread ? 'bg-primary' : 'bg-[#c6ced9]',
                        )}
                        aria-hidden="true"
                      />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="text-[12.5px] font-medium text-foreground">{notification.title}</span>
                        <span className="shrink-0 text-[11px] text-faint-foreground">{notification.time}</span>
                      </span>
                      <span className="mt-0.5 block text-[12px] leading-[1.45] text-muted-foreground">
                        {notification.detail}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </DropdownMenuContent>
        </DropdownMenu>

        <span className="mx-1 hidden h-6 w-px bg-border sm:block" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="flex items-center gap-2 rounded-lg p-1 outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30 sm:pr-1.5"
              aria-label={`Account menu for ${profile.name}`}
            >
              <span className="flex size-7 items-center justify-center rounded-full bg-primary-soft text-[11px] font-semibold text-primary-soft-foreground">
                {initialsOf(profile.name)}
              </span>
              <span className="hidden text-[13px] font-medium text-foreground xl:inline">{profile.name}</span>
              <ChevronDown className="hidden size-3.5 text-faint-foreground sm:block" aria-hidden="true" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[232px]">
            <DropdownMenuLabel className="normal-case tracking-normal text-[12px] text-muted-foreground">
              <span className="block text-[13px] font-medium text-foreground">{profile.name}</span>
              <span className="block font-normal">{profile.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate('/settings')}>
              <User aria-hidden="true" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate('/settings')}>
              <Settings aria-hidden="true" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleSignOut}>
              <LogOut aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
