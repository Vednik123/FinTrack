import type { ReactNode } from 'react'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface DetailDrawerProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: ReactNode
  description?: ReactNode
  size?: 'default' | 'wide'
  footer?: ReactNode
  children: ReactNode
}

export function DetailDrawer({
  open,
  onOpenChange,
  title,
  description,
  size = 'default',
  footer,
  children,
}: DetailDrawerProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className={cn(size === 'wide' && 'max-w-[760px]')}>
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {description ? (
            <SheetDescription>{description}</SheetDescription>
          ) : (
            <SheetDescription className="sr-only">Details panel</SheetDescription>
          )}
        </SheetHeader>
        <SheetBody>{children}</SheetBody>
        {footer && <SheetFooter>{footer}</SheetFooter>}
      </SheetContent>
    </Sheet>
  )
}

export interface DetailItem {
  label: string
  value: ReactNode
}

export function DetailList({ items, className }: { items: DetailItem[]; className?: string }) {
  return (
    <dl className={cn('grid grid-cols-[132px_minmax(0,1fr)] gap-x-4 gap-y-2.5 text-[13px]', className)}>
      {items.map((item) => (
        <div key={item.label} className="contents">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 text-foreground">{item.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export function DrawerSection({
  title,
  action,
  children,
  className,
}: {
  title: string
  action?: ReactNode
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn('border-b border-border py-4 first:pt-1 last:border-b-0', className)}>
      <div className="mb-2.5 flex items-center justify-between gap-3">
        <h4 className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-faint-foreground">{title}</h4>
        {action}
      </div>
      {children}
    </section>
  )
}
