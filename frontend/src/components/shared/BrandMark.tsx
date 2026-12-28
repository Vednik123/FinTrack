import { Link } from 'react-router-dom'
import { cn } from '@/lib/utils'

export function LedgerMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 7.5h12M6 12h13M6 16.5h7"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="17.2" cy="16.5" r="1.7" fill="currentColor" />
    </svg>
  )
}

interface BrandProps {
  to?: string
  subtitle?: string
  subtitleClassName?: string
  tone?: 'light' | 'dark'
  className?: string
}

export function Brand({ to = '/', subtitle, subtitleClassName, tone = 'light', className }: BrandProps) {
  const dark = tone === 'dark'
  return (
    <Link
      to={to}
      className={cn(
        'inline-flex min-w-0 items-center gap-2.5 rounded-lg outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-ring/30',
        className,
      )}
      aria-label="FinTrack home"
    >
      <span
        className={cn(
          'flex size-8 shrink-0 items-center justify-center rounded-[8px] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]',
          dark ? 'bg-card text-brand-deep' : 'bg-primary text-primary-foreground',
        )}
      >
        <LedgerMark className="size-[19px]" />
      </span>
      {subtitle !== undefined && (
        <span className="flex min-w-0 flex-col">
          <span
            className={cn(
              'text-[15px] font-semibold leading-none tracking-[-0.01em]',
              dark ? 'text-brand-deep-foreground' : 'text-foreground',
            )}
          >
            FinTrack
          </span>
          {subtitle && (
            <span
              className={cn(
                'mt-1 truncate text-[11px] leading-none',
                dark ? 'text-brand-deep-muted' : 'text-muted-foreground',
                subtitleClassName,
              )}
            >
              {subtitle}
            </span>
          )}
        </span>
      )}
      {subtitle === undefined && (
        <span
          className={cn(
            'text-[15px] font-semibold leading-none tracking-[-0.01em]',
            dark ? 'text-brand-deep-foreground' : 'text-foreground',
          )}
        >
          FinTrack
        </span>
      )}
    </Link>
  )
}
