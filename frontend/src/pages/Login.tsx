import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { AuthLayout } from '@/components/auth/AuthLayout'
import { AuthFieldError, AuthFormError } from '@/components/auth/FormFeedback'
import { PasswordInput } from '@/components/auth/PasswordInput'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuth } from '@/hooks/useAuth'

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Enter your email address.')
    .pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
})

type LoginValues = z.infer<typeof loginSchema>

function resolveRedirect(from: unknown) {
  if (
    typeof from === 'string' &&
    from.startsWith('/') &&
    !from.startsWith('//') &&
    !from.startsWith('/login') &&
    !from.startsWith('/signup')
  ) {
    return from
  }
  return '/dashboard'
}

export default function Login() {
  const { user, isReady, initializationError, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  if (isReady && user) return <Navigate to="/dashboard" replace />

  const redirectTo = resolveRedirect((location.state as { from?: string } | null)?.from)
  const busy = isSubmitting

  const finishSignIn = (name: string) => {
    toast.success(`Welcome back, ${name.split(' ')[0]}`)
    navigate(redirectTo, { replace: true })
  }

  const onSubmit = async (values: LoginValues) => {
    setFormError(null)
    try {
      const signedIn = await signIn(values.email, values.password)
      finishSignIn(signedIn.name)
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to sign in right now. Please try again.')
    }
  }

  return (
    <AuthLayout
      title="Log in to FinTrack"
      subtitle="Pick up where you left off — review reconciliations, resolve discrepancies and export reports."
      footer={
        <p>
          New to FinTrack?{' '}
          <Link
            to="/signup"
            state={location.state}
            className="rounded font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            Create an account
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthFormError message={formError ?? initializationError} />

        <div>
          <Label htmlFor="login-email" className="mb-1.5">
            Email
          </Label>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...register('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'login-email-error' : undefined}
          />
          <AuthFieldError id="login-email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="login-password" className="mb-1.5">
            Password
          </Label>
          <PasswordInput
            id="login-password"
            autoComplete="current-password"
            placeholder="Enter your password"
            {...register('password')}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'login-password-error' : undefined}
          />
          <AuthFieldError id="login-password-error" message={errors.password?.message} />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={busy}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </Button>
      </form>

    </AuthLayout>
  )
}
