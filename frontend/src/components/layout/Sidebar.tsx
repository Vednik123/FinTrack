import { Link, NavLink, useNavigate } from 'react-router-dom'
import {
  ArrowLeftRight,
  ChevronsUpDown,
  CloudUpload,
  FileChartColumn,
  GitCompareArrows,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Settings,
  TriangleAlert,
  User,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LedgerMark } from '@/components/shared/BrandMark'
import { useAuth } from '@/hooks/useAuth'
import { useWorkspace } from '@/hooks/useWorkspace'
import { cn, initialsOf } from '@/lib/utils'

interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  end?: boolean
  badge?: 'openDiscrepancies'
}

interface NavSection {
  label: string
  items: NavItem[]
}

const NAV_SECTIONS: NavSection[] = [
  {
    label: 'Overview',
    items: [{ to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Transactions',
    items: [
      { to: '/transactions', label: 'All Transactions', icon: ArrowLeftRight },
      { to: '/upload', label: 'Upload Files', icon: CloudUpload },
      { to: '/reconciliation', label: 'Reconciliation', icon: GitCompareArrows },
      { to: '/discrepancies', label: 'Discrepancies', icon: TriangleAlert, badge: 'openDiscrepancies' },
    ],
  },
  {
    label: 'Reporting',
    items: [{ to: '/reports', label: 'Reports', icon: FileChartColumn }],
  },
  {
    label: 'System',
    items: [
      { to: '/jobs', label: 'Processing Jobs', icon: ListChecks },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

interface SidebarProps {
  collapsed?: boolean
  onNavigate?: () => void
}

export function Sidebar({ collapsed = false, onNavigate }: SidebarProps) {
  const navigate = useNavigate()
  const { signOut } = useAuth()
  const { discrepancies, settings } = useWorkspace()

  const openDiscrepancies = discrepancies.filter((item) => item.status !== 'RESOLVED').length
  const profile = settings.profile

  const handleNavigate = (to: string) => {
    navigate(to)
    onNavigate?.()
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
      handleNavigate('/login')
    }
  }

  return (
    <div className="flex h-full flex-col bg-card">
      <div
        className={cn(
          'flex h-16 shrink-0 items-center border-b border-border px-4',
          collapsed && 'justify-center px-0',
        )}
      >
        <Link
          to="/dashboard"
          onClick={onNavigate}
          className={cn('flex min-w-0 items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/30', collapsed && 'justify-center')}
          aria-label="FinTrack — go to dashboard"
        >
          <span className="flex size-8 shrink-0 items-center justify-center rounded-[8px] bg-primary text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]">
            <LedgerMark className="size-[19px]" />
          </span>
          {!collapsed && (
            <span className="flex min-w-0 flex-col">
              <span className="text-[15px] font-semibold leading-none tracking-[-0.01em] text-foreground">
                FinTrack
              </span>
              <span className="mt-1 truncate text-[11px] leading-none text-muted-foreground">
                Transaction Operations
              </span>
            </span>
          )}
        </Link>
      </div>

      <nav aria-label="Primary" className="flex-1 overflow-y-auto px-3 py-3">
        <div className="flex flex-col gap-5">
          {NAV_SECTIONS.map((section, sectionIndex) => (
            <div key={section.label}>
              {collapsed ? (
                sectionIndex > 0 ? (
                  <div className="mx-2 mb-2 h-px bg-border" aria-hidden="true" />
                ) : null
              ) : (
                <p className="mb-1.5 px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-faint-foreground">
                  {section.label}
                </p>
              )}
              <ul className="flex flex-col gap-0.5">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const badgeCount = item.badge === 'openDiscrepancies' ? openDiscrepancies : 0
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onNavigate}
                        title={collapsed ? item.label : undefined}
                        className={({ isActive }) =>
                          cn(
                            'group relative flex h-[34px] items-center gap-2.5 rounded-lg text-[13px] font-medium outline-none transition-colors',
                            'focus-visible:ring-2 focus-visible:ring-ring/30',
                            collapsed ? 'justify-center px-0' : 'px-2.5',
                            isActive
                              ? 'bg-primary-soft text-primary-soft-foreground'
                              : 'text-neutral-ink hover:bg-accent hover:text-foreground',
                          )
                        }
                      >
                        {({ isActive }) => (
                          <>
                            {isActive && (
                              <span
                                className="absolute left-0 top-1/2 h-3.5 w-[2.5px] -translate-y-1/2 rounded-r-full bg-primary"
                                aria-hidden="true"
                              />
                            )}
                            <Icon
                              className={cn('size-[17px] shrink-0', isActive ? 'text-primary' : 'text-[#6b7688]')}
                              strokeWidth={1.8}
                              aria-hidden="true"
                            />
                            {!collapsed && <span className="truncate">{item.label}</span>}
                            {!collapsed && badgeCount > 0 && (
                              <span className="ml-auto rounded px-1.5 py-0.5 text-[11px] font-semibold leading-none tabular-nums text-warning">
                                {badgeCount}
                              </span>
                            )}
                            {collapsed && <span className="sr-only">{item.label}</span>}
                          </>
                        )}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </div>
      </nav>

      <div className="shrink-0 border-t border-border p-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className={cn(
                'flex w-full items-center gap-2.5 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/30',
                collapsed && 'justify-center',
              )}
              aria-label={`Account menu for ${profile.name}`}
            >
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11.5px] font-semibold text-primary-soft-foreground">
                {initialsOf(profile.name)}
              </span>
              {!collapsed && (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium leading-4 text-foreground">
                      {profile.name}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] leading-4 text-muted-foreground">
                      {profile.role}
                    </span>
                  </span>
                  <ChevronsUpDown className="size-3.5 shrink-0 text-faint-foreground" aria-hidden="true" />
                </>
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" sideOffset={8} className="w-[232px]">
            <DropdownMenuLabel className="normal-case tracking-normal text-[12px] text-muted-foreground">
              <span className="block text-[13px] font-medium text-foreground">{profile.name}</span>
              <span className="block font-normal">{profile.email}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => handleNavigate('/settings')}>
              <User aria-hidden="true" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => handleNavigate('/settings')}>
              <Settings aria-hidden="true" />
              Workspace settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={handleSignOut}>
              <LogOut aria-hidden="true" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  )
}
