import { CircleAlert } from 'lucide-react'

export function AuthFormError({ message }: { message?: string | null }) {
  if (!message) return null
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2.5 text-[12.5px] leading-snug text-danger"
    >
      <CircleAlert className="mt-px size-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />
      <span>{message}</span>
    </div>
  )
}

export function AuthFieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-[12px] text-danger">
      {message}
    </p>
  )
}
