import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

function Input({ className, type, ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        'flex h-9 w-full min-w-0 rounded-lg border border-input bg-card px-3 py-1 text-[13px] text-foreground shadow-[0_1px_1px_rgba(16,24,40,0.02)] outline-none transition-[border-color,box-shadow] placeholder:text-faint-foreground',
        'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/20',
        'disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground',
        'aria-invalid:border-danger aria-invalid:ring-2 aria-invalid:ring-danger/15',
        'file:mr-2 file:rounded-md file:border-0 file:bg-secondary file:px-2 file:py-1 file:text-xs file:font-medium file:text-foreground',
        className,
      )}
      {...props}
    />
  )
}

export { Input }
