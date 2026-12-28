import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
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

const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name.').max(60, 'Use 60 characters or fewer.'),
    email: z
      .string()
      .trim()
      .min(1, 'Enter your work email.')
      .pipe(z.email('Enter a valid email address.')),
    password: z
      .string()
      .min(8, 'Use at least 8 characters.')
      .max(72, 'Use 72 characters or fewer.')
      .regex(/[A-Za-z]/, 'Include at least one letter.')
      .regex(/\d/, 'Include at least one number.'),
    confirmPassword: z.string().min(1, 'Re-enter your password.'),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: 'Passwords do not match.',
    path: ['confirmPassword'],
  })

type SignupValues = z.infer<typeof signupSchema>

export default function Signup() {
  const { user, isReady, signUp } = useAuth()
  const navigate = useNavigate()
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  if (isReady && user) return <Navigate to="/dashboard" replace />

  const onSubmit = async (values: SignupValues) => {
    setFormError(null)
    try {
      const created = await signUp({
        name: values.name,
        email: values.email,
        password: values.password,
      })
      toast.success('Account created', { description: `Welcome to FinTrack, ${created.name.split(' ')[0]}.` })
      navigate('/dashboard', { replace: true })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Unable to create your account right now. Please try again.')
    }
  }

  return (
    <AuthLayout
      title="Create your FinTrack account"
      subtitle="Open a workspace with sample transactions, then reconcile your first statement in minutes."
      footer={
        <p>
          Already have an account?{' '}
          <Link
            to="/login"
            className="rounded font-medium text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring/30"
          >
            Log in
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <AuthFormError message={formError} />

        <div>
          <Label htmlFor="signup-name" className="mb-1.5">
            Full name
          </Label>
          <Input
            id="signup-name"
            autoComplete="name"
            placeholder="e.g. Ananya Sharma"
            {...register('name')}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? 'signup-name-error' : undefined}
          />
          <AuthFieldError id="signup-name-error" message={errors.name?.message} />
        </div>

        <div>
          <Label htmlFor="signup-email" className="mb-1.5">
            Work email
          </Label>
          <Input
            id="signup-email"
            type="email"
            autoComplete="email"
            placeholder="you@company.com"
            {...register('email')}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? 'signup-email-error' : undefined}
          />
          <AuthFieldError id="signup-email-error" message={errors.email?.message} />
        </div>

        <div>
          <Label htmlFor="signup-password" className="mb-1.5">
            Password
          </Label>
          <PasswordInput
            id="signup-password"
            autoComplete="new-password"
            placeholder="Create a password"
            {...register('password')}
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? 'signup-password-error' : 'signup-password-hint'}
          />
          {errors.password ? (
            <AuthFieldError id="signup-password-error" message={errors.password.message} />
          ) : (
            <p id="signup-password-hint" className="mt-1.5 text-[12px] text-muted-foreground">
              At least 8 characters, including a letter and a number.
            </p>
          )}
        </div>

        <div>
          <Label htmlFor="signup-confirm-password" className="mb-1.5">
            Confirm password
          </Label>
          <PasswordInput
            id="signup-confirm-password"
            autoComplete="new-password"
            placeholder="Re-enter your password"
            {...register('confirmPassword')}
            aria-invalid={Boolean(errors.confirmPassword)}
            aria-describedby={errors.confirmPassword ? 'signup-confirm-password-error' : undefined}
          />
          <AuthFieldError id="signup-confirm-password-error" message={errors.confirmPassword?.message} />
        </div>

        <Button type="submit" size="lg" className="mt-1 w-full" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Creating account…
            </>
          ) : (
            'Create account'
          )}
        </Button>
      </form>

      <p className="mt-4 text-[12px] leading-relaxed text-muted-foreground">
        New accounts open as workspace administrators so you can explore reconciliation settings and sample data.
      </p>
    </AuthLayout>
  )
}
