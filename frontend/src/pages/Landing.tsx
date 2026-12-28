import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  Check,
  FileChartColumn,
  GitCompareArrows,
  ListChecks,
  SlidersHorizontal,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Brand } from '@/components/shared/BrandMark'
import { ReconciliationPreview } from '@/components/landing/ReconciliationPreview'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/hooks/useAuth'

const STEPS = [
  {
    title: 'Create your account',
    body: 'Sign up with your work email and open a FinTrack workspace that already contains sample transactions to explore.',
  },
  {
    title: 'Upload two CSVs',
    body: 'Add a bank statement and your internal ledger. FinTrack checks that every required column is present before you run.',
  },
  {
    title: 'Run reconciliation',
    body: 'Records are matched on Account ID, amount, currency and transaction date. Mismatches, gaps and duplicates are flagged.',
  },
  {
    title: 'Review and report',
    body: 'Work through discrepancies, add resolution notes, then export results and reports as CSV, JSON or PDF.',
  },
]

const FEATURES: Array<{ icon: LucideIcon; title: string; body: string }> = [
  {
    icon: GitCompareArrows,
    title: 'Matching engine',
    body: 'Compare bank and ledger records on Account ID, amount, currency and date, with configurable date and amount tolerances.',
  },
  {
    icon: TriangleAlert,
    title: 'Discrepancy detection',
    body: 'Classify amount mismatches, date mismatches, entries missing from either side, and duplicates — with the difference called out.',
  },
  {
    icon: ListChecks,
    title: 'Review workflow',
    body: 'Track discrepancies from open to in review to resolved, and attach a resolution note so every decision is documented.',
  },
  {
    icon: FileChartColumn,
    title: 'Reports and exports',
    body: 'Turn each run into a report and export reconciliation results, discrepancies or the transaction register in a few clicks.',
  },
  {
    icon: Activity,
    title: 'Live processing jobs',
    body: 'Follow every import, reconciliation and export with step-level progress, record counts and completion times.',
  },
  {
    icon: SlidersHorizontal,
    title: 'Workspace settings',
    body: 'Tune matching rules, default currency, time zone and notification preferences for the way your team closes the books.',
  },
]

const HERO_POINTS = ['4-step workflow', 'CSV in, reports out', 'Seeded sample workspace']

export default function Landing() {
  const { user, isReady } = useAuth()
  const signedIn = isReady && user !== null

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-foreground focus:shadow-lg focus:ring-2 focus:ring-ring/40"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-border/80 bg-background/85 backdrop-blur">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <Brand to="/" subtitle="Transaction Operations" subtitleClassName="hidden sm:block" />

          <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
            <a
              href="#how-it-works"
              className="rounded text-[13.5px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              How it works
            </a>
            <a
              href="#features"
              className="rounded text-[13.5px] font-medium text-muted-foreground outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/30"
            >
              Features
            </a>
          </nav>

          <div className="flex items-center gap-2">
            {signedIn ? (
              <Button asChild size="sm" className="h-9">
                <Link to="/dashboard">Open dashboard</Link>
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" size="sm" className="h-9">
                  <Link to="/login">Log in</Link>
                </Button>
                <Button asChild size="sm" className="h-9">
                  <Link to="/signup">Create account</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      </header>

      <main id="main-content">
        <section className="relative overflow-hidden">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-12 px-4 pb-16 pt-12 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:gap-12 lg:px-8 lg:pb-24 lg:pt-20">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 text-[12px] font-medium text-neutral-ink shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
                Bank-to-ledger reconciliation workspace
              </p>
              <h1 className="mt-5 text-balance text-[34px] font-semibold leading-[1.08] tracking-[-0.03em] text-foreground sm:text-[44px] lg:text-[50px]">
                Match every transaction. <span className="text-primary">Explain every difference.</span>
              </h1>
              <p className="mt-5 max-w-[48ch] text-pretty text-[15px] leading-relaxed text-muted-foreground sm:text-[16px]">
                FinTrack compares your bank statement with your internal ledger, flags amount, date, missing and
                duplicate discrepancies, and leaves your team with an audit-ready record of every run.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                {signedIn ? (
                  <Button asChild size="lg">
                    <Link to="/dashboard">
                      Open dashboard
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg">
                      <Link to="/signup">
                        Create account
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild size="lg" variant="outline">
                      <Link to="/login">Log in</Link>
                    </Button>
                  </>
                )}
              </div>

              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[12.5px] text-muted-foreground">
                {HERO_POINTS.map((point) => (
                  <li key={point} className="flex items-center gap-1.5">
                    <Check className="size-3.5 text-success" strokeWidth={2.2} aria-hidden="true" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>

            <div className="min-w-0">
              <ReconciliationPreview />
            </div>
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-20 border-t border-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-[620px]">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-primary">How it works</p>
              <h2 className="mt-3 text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">
                From two CSVs to a reconciled ledger in four steps
              </h2>
              <p className="mt-3 max-w-[56ch] text-pretty text-[14px] leading-relaxed text-muted-foreground">
                No setup call, no spreadsheet formulas. Sign in, upload your files and let FinTrack do the matching —
                then decide what each exception means.
              </p>
            </div>

            <ol className="mt-11 grid gap-x-8 gap-y-9 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((step, index) => (
                <li key={step.title}>
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[12px] font-semibold text-primary">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="h-px flex-1 bg-border" aria-hidden="true" />
                  </div>
                  <h3 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-foreground">{step.title}</h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 border-t border-border bg-background">
          <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <div className="max-w-[620px]">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-primary">Inside the workspace</p>
              <h2 className="mt-3 text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-[32px]">
                Everything the monthly close asks for
              </h2>
              <p className="mt-3 max-w-[56ch] text-pretty text-[14px] leading-relaxed text-muted-foreground">
                Reconciliation is more than a diff. FinTrack keeps the rules, the exceptions, the notes and the
                exports in one place so the numbers hold up when someone asks.
              </p>
            </div>

            <ul className="mt-11 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, body }) => (
                <li key={title} className="card-surface p-5">
                  <span className="flex size-9 items-center justify-center rounded-lg bg-primary-soft text-primary-soft-foreground">
                    <Icon className="size-[18px]" strokeWidth={1.8} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-[14.5px] font-semibold tracking-[-0.01em] text-foreground">{title}</h3>
                  <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">{body}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="border-t border-border bg-card">
          <div className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
            <div className="ledger-lines relative overflow-hidden rounded-2xl bg-brand-deep px-6 py-10 sm:px-10 lg:flex lg:items-center lg:justify-between lg:gap-10 lg:px-12 lg:py-12">
              <div>
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-brand-deep-muted">
                  Get started
                </p>
                <h2 className="mt-3 max-w-[22ch] text-balance text-[26px] font-semibold leading-tight tracking-[-0.02em] text-brand-deep-foreground sm:text-[30px]">
                  Ready to reconcile your next statement?
                </h2>
                <p className="mt-3 max-w-[48ch] text-pretty text-[14px] leading-relaxed text-brand-deep-muted">
                  Create an account to open your workspace in under a minute, or log in to pick up where you left off.
                </p>
              </div>

              <div className="mt-7 flex flex-col gap-3 sm:flex-row lg:mt-0 lg:shrink-0">
                {signedIn ? (
                  <Button asChild size="lg" className="bg-card text-foreground hover:bg-secondary">
                    <Link to="/dashboard">
                      Open dashboard
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                ) : (
                  <>
                    <Button asChild size="lg" className="bg-card text-foreground hover:bg-secondary">
                      <Link to="/signup">
                        Create account
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button
                      asChild
                      size="lg"
                      variant="outline"
                      className="border-white/25 bg-transparent text-brand-deep-foreground hover:bg-white/10 hover:text-brand-deep-foreground"
                    >
                      <Link to="/login">Log in</Link>
                    </Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-9 sm:px-6 lg:flex-row lg:items-start lg:justify-between lg:px-8">
          <div>
            <Brand to="/" subtitle="Transaction Operations" />
            <p className="mt-3 max-w-[54ch] text-[12.5px] leading-relaxed text-muted-foreground">
              Bank-to-ledger reconciliation for finance and operations teams. This prototype keeps accounts and
              sessions in your browser.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-muted-foreground">
            <a href="#how-it-works" className="rounded transition-colors hover:text-foreground">
              How it works
            </a>
            <Link to="/login" className="rounded transition-colors hover:text-foreground">
              Log in
            </Link>
            <Link to="/signup" className="rounded transition-colors hover:text-foreground">
              Create account
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
