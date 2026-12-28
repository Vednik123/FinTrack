import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, Check } from 'lucide-react'
import { Brand } from '@/components/shared/BrandMark'

const HIGHLIGHTS = [
  'Match bank statements to your ledger on account, amount, currency and date.',
  'Flag amount, date, missing and duplicate discrepancies automatically.',
  'Resolve exceptions with notes, then export audit-ready reports.',
]

const RUN_STATS = [
  { value: '4,812', label: 'Compared' },
  { value: '4,388', label: 'Matched' },
  { value: '424', label: 'Flagged' },
]

interface AuthLayoutProps {
  title: string
  subtitle: string
  children: ReactNode
  footer: ReactNode
}

export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <div className="flex min-h-screen w-full flex-col lg:w-[54%] xl:w-1/2">
        <header className="flex items-center justify-between gap-4 px-5 py-5 sm:px-8">
          <Brand to="/" subtitle="Transaction Operations" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Back to home
          </Link>
        </header>

        <main className="flex flex-1 items-center justify-center px-5 py-6 sm:px-8">
          <div className="w-full max-w-[400px]">
            <h1 className="text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foreground">
              {title}
            </h1>
            <p className="mt-2 text-pretty text-[13.5px] leading-relaxed text-muted-foreground">{subtitle}</p>
            <div className="mt-7">{children}</div>
            <div className="mt-6 text-[13px] text-muted-foreground">{footer}</div>
          </div>
        </main>

        <footer className="px-5 pb-6 sm:px-8">
          <p className="max-w-[52ch] text-[11.5px] leading-relaxed text-faint-foreground">
            Prototype build: accounts are stored in this browser with hashed passwords. Connect the Quarkus auth API
            later to move accounts and sessions server-side.
          </p>
        </footer>
      </div>

      <aside className="ledger-lines sticky top-0 hidden h-screen overflow-hidden bg-brand-deep lg:flex lg:w-[46%] lg:flex-col lg:justify-between lg:p-10 xl:w-1/2 xl:p-14">
        <Brand to="/" subtitle="Transaction Operations" tone="dark" />

        <div className="max-w-[440px]">
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.12em] text-brand-deep-muted">
            Bank-to-ledger reconciliation
          </p>
          <h2 className="mt-4 text-balance text-[30px] font-semibold leading-[1.12] tracking-[-0.025em] text-brand-deep-foreground xl:text-[36px]">
            Every transaction accounted for. Every difference explained.
          </h2>
          <ul className="mt-8 flex flex-col gap-3.5">
            {HIGHLIGHTS.map((item) => (
              <li key={item} className="flex items-start gap-3 text-[13.5px] leading-relaxed text-brand-deep-foreground/90">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white/10">
                  <Check className="size-3 text-brand-deep-foreground" strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="max-w-[440px] rounded-2xl border border-white/10 bg-white/[0.06] p-5">
          <div className="flex items-center justify-between gap-3">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.1em] text-brand-deep-muted">
              Latest run · RUN-2041
            </p>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-medium text-brand-deep-foreground">
              <span className="size-1.5 rounded-full bg-[#5fd0a4]" aria-hidden="true" />
              Completed
            </span>
          </div>
          <dl className="mt-4 grid grid-cols-3 gap-4">
            {RUN_STATS.map((stat) => (
              <div key={stat.label} className="flex flex-col">
                <dt className="order-2 mt-1.5 text-[11.5px] text-brand-deep-muted">{stat.label}</dt>
                <dd className="order-1 text-[21px] font-semibold leading-none tracking-[-0.01em] tabular-nums text-brand-deep-foreground">
                  {stat.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </aside>
    </div>
  )
}
