import { Controller, useForm } from 'react-hook-form'
import { useEffect } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { useWorkspace } from '@/hooks/useWorkspace'

const CURRENCY_OPTIONS = [
  { value: 'INR', label: 'INR — Indian Rupee' },
  { value: 'USD', label: 'USD — US Dollar' },
  { value: 'EUR', label: 'EUR — Euro' },
  { value: 'GBP', label: 'GBP — British Pound' },
]

const TIME_ZONE_OPTIONS = [
  { value: 'Asia/Kolkata (GMT+05:30)', label: 'Asia/Kolkata (GMT+05:30)' },
  { value: 'Asia/Singapore (GMT+08:00)', label: 'Asia/Singapore (GMT+08:00)' },
  { value: 'Europe/London (GMT+00:00)', label: 'Europe/London (GMT+00:00)' },
  { value: 'America/New_York (GMT−05:00)', label: 'America/New_York (GMT−05:00)' },
  { value: 'UTC', label: 'UTC' },
]

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null
  return (
    <p id={id} role="alert" className="mt-1.5 text-[12px] text-danger">
      {message}
    </p>
  )
}

function SaveFooter({
  isDirty,
  isSubmitting,
  hint = 'Unsaved changes',
}: {
  isDirty: boolean
  isSubmitting: boolean
  hint?: string
}) {
  return (
    <CardFooter className="justify-end gap-3">
      {isDirty && <span className="text-[12px] text-muted-foreground">{hint}</span>}
      <Button type="submit" size="sm" disabled={!isDirty || isSubmitting}>
        Save changes
      </Button>
    </CardFooter>
  )
}

/* ------------------------------ General ------------------------------ */

const generalSchema = z.object({
  workspaceName: z
    .string()
    .trim()
    .min(2, 'Workspace name must be at least 2 characters.')
    .max(60, 'Use 60 characters or fewer.'),
  defaultCurrency: z.string().min(1, 'Select a default currency.'),
  timeZone: z.string().min(1, 'Select a time zone.'),
})

type GeneralValues = z.infer<typeof generalSchema>

export function GeneralSettingsCard() {
  const { settings, updateSettings } = useWorkspace()
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<GeneralValues>({
    resolver: zodResolver(generalSchema),
    defaultValues: settings.general,
  })

  useEffect(() => reset(settings.general), [reset, settings.general])

  const onSubmit = async (values: GeneralValues) => {
    try {
      await updateSettings({ general: values })
      reset(values)
      toast.success('General settings saved', { description: `Workspace defaults updated for ${values.workspaceName}.` })
    } catch (error) {
      toast.error('Could not save general settings', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader className="pb-4">
          <div>
            <CardTitle>General Settings</CardTitle>
            <CardDescription>Workspace identity and regional defaults.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pb-5">
          <div>
            <Label htmlFor="workspace-name" className="mb-1.5">
              Workspace name
            </Label>
            <Input
              id="workspace-name"
              {...register('workspaceName')}
              aria-invalid={Boolean(errors.workspaceName)}
              aria-describedby={errors.workspaceName ? 'workspace-name-error' : undefined}
            />
            <FieldError id="workspace-name-error" message={errors.workspaceName?.message} />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="default-currency" className="mb-1.5">
                Default currency
              </Label>
              <Controller
                control={control}
                name="defaultCurrency"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="default-currency" aria-label="Default currency">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError id="default-currency-error" message={errors.defaultCurrency?.message} />
            </div>

            <div>
              <Label htmlFor="time-zone" className="mb-1.5">
                Time zone
              </Label>
              <Controller
                control={control}
                name="timeZone"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="time-zone" aria-label="Time zone">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_ZONE_OPTIONS.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
              <FieldError id="time-zone-error" message={errors.timeZone?.message} />
            </div>
          </div>

          <p className="text-[12px] leading-relaxed text-muted-foreground">
            CSV records retain their supplied currency. The default currency is a workspace display preference.
          </p>
        </CardContent>
        <SaveFooter isDirty={isDirty} isSubmitting={isSubmitting} />
      </form>
    </Card>
  )
}

/* --------------------------- Reconciliation --------------------------- */

const reconciliationSchema = z
  .object({
    accountId: z.boolean(),
    amount: z.boolean(),
    currency: z.boolean(),
    date: z.boolean(),
    dateToleranceDays: z
      .number({ error: 'Enter a valid number of days.' })
      .int('Use whole days.')
      .min(0, 'Tolerance cannot be negative.')
      .max(30, 'Use 30 days or fewer.'),
    amountTolerance: z
      .number({ error: 'Enter a valid amount.' })
      .min(0, 'Tolerance cannot be negative.')
      .max(10000, 'Use an amount of 10,000 or less.'),
  })
  .refine((values) => values.accountId || values.amount || values.currency || values.date, {
    message: 'Keep at least one matching criterion selected.',
    path: ['accountId'],
  })

type ReconciliationValues = z.infer<typeof reconciliationSchema>

const CRITERIA_FIELDS: Array<{ name: 'accountId' | 'amount' | 'currency' | 'date'; label: string }> = [
  { name: 'accountId', label: 'Account ID' },
  { name: 'amount', label: 'Amount' },
  { name: 'currency', label: 'Currency' },
  { name: 'date', label: 'Transaction Date' },
]

export function ReconciliationSettingsCard() {
  const { settings, updateSettings } = useWorkspace()
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ReconciliationValues>({
    resolver: zodResolver(reconciliationSchema),
    defaultValues: {
      ...settings.reconciliation.criteria,
      dateToleranceDays: settings.reconciliation.dateToleranceDays,
      amountTolerance: settings.reconciliation.amountTolerance,
    },
  })

  useEffect(() => reset({
    ...settings.reconciliation.criteria,
    dateToleranceDays: settings.reconciliation.dateToleranceDays,
    amountTolerance: settings.reconciliation.amountTolerance,
  }), [reset, settings.reconciliation])

  const criteriaError = errors.accountId?.message

  const onSubmit = async (values: ReconciliationValues) => {
    try {
      await updateSettings({
        reconciliation: {
          criteria: {
            accountId: values.accountId,
            amount: values.amount,
            currency: values.currency,
            date: values.date,
          },
          dateToleranceDays: values.dateToleranceDays,
          amountTolerance: values.amountTolerance,
        },
      })
      reset(values)
      toast.success('Reconciliation settings saved', {
        description: 'Defaults will apply to the next reconciliation you run.',
      })
    } catch (error) {
      toast.error('Could not save reconciliation settings', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader className="pb-4">
          <div>
            <CardTitle>Reconciliation Settings</CardTitle>
            <CardDescription>Default matching rules applied to new reconciliation runs.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pb-5">
          <fieldset>
            <legend className="mb-1.5 text-[12.5px] font-medium text-foreground">Default matching criteria</legend>
            <div className="flex min-h-9 flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border border-input bg-card px-3 py-2">
              {CRITERIA_FIELDS.map((field) => (
                <Controller
                  key={field.name}
                  control={control}
                  name={field.name}
                  render={({ field: controllerField }) => (
                    <label className="flex cursor-pointer select-none items-center gap-1.5 text-[12.5px] text-neutral-ink">
                      <Checkbox
                        checked={controllerField.value}
                        onCheckedChange={(checked) => controllerField.onChange(checked === true)}
                      />
                      {field.label}
                    </label>
                  )}
                />
              ))}
            </div>
            <FieldError id="criteria-error" message={criteriaError} />
          </fieldset>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="date-tolerance" className="mb-1.5">
                Date tolerance <span className="font-normal text-muted-foreground">(days)</span>
              </Label>
              <Input
                id="date-tolerance"
                type="number"
                min={0}
                max={30}
                step={1}
                inputMode="numeric"
                {...register('dateToleranceDays', { valueAsNumber: true })}
                aria-invalid={Boolean(errors.dateToleranceDays)}
                aria-describedby={errors.dateToleranceDays ? 'date-tolerance-error' : 'date-tolerance-hint'}
              />
              {errors.dateToleranceDays ? (
                <FieldError id="date-tolerance-error" message={errors.dateToleranceDays.message} />
              ) : (
                <p id="date-tolerance-hint" className="mt-1.5 text-[12px] text-muted-foreground">
                  Dates within ± this many days are treated as equal.
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="amount-tolerance" className="mb-1.5">
                Amount tolerance <span className="font-normal text-muted-foreground">(₹)</span>
              </Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[13px] text-muted-foreground">
                  ₹
                </span>
                <Input
                  id="amount-tolerance"
                  type="number"
                  min={0}
                  step={0.01}
                  inputMode="decimal"
                  className="pl-7"
                  {...register('amountTolerance', { valueAsNumber: true })}
                  aria-invalid={Boolean(errors.amountTolerance)}
                  aria-describedby={errors.amountTolerance ? 'amount-tolerance-error' : 'amount-tolerance-hint'}
                />
              </div>
              {errors.amountTolerance ? (
                <FieldError id="amount-tolerance-error" message={errors.amountTolerance.message} />
              ) : (
                <p id="amount-tolerance-hint" className="mt-1.5 text-[12px] text-muted-foreground">
                  Differences up to this amount are treated as a match.
                </p>
              )}
            </div>
          </div>
        </CardContent>
        <SaveFooter isDirty={isDirty} isSubmitting={isSubmitting} />
      </form>
    </Card>
  )
}

/* ------------------------------ Profile ------------------------------ */

const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name.').max(60, 'Use 60 characters or fewer.'),
  email: z.email('Enter a valid email address.'),
})

type ProfileValues = z.infer<typeof profileSchema>

export function ProfileSettingsCard() {
  const { settings, updateSettings } = useWorkspace()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: settings.profile.name, email: settings.profile.email },
  })

  useEffect(() => reset({
    name: settings.profile.name,
    email: settings.profile.email,
  }), [reset, settings.profile.name, settings.profile.email])

  const onSubmit = async (values: ProfileValues) => {
    try {
      await updateSettings({ profile: values })
      reset(values)
      toast.success('Profile updated', { description: `Saved changes for ${values.name}.` })
    } catch (error) {
      toast.error('Could not update profile', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader className="pb-4">
          <div>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Your name, contact email and workspace role.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 pb-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="profile-name" className="mb-1.5">
                Name
              </Label>
              <Input
                id="profile-name"
                autoComplete="name"
                {...register('name')}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? 'profile-name-error' : undefined}
              />
              <FieldError id="profile-name-error" message={errors.name?.message} />
            </div>

            <p className="self-end pb-2 text-[12px] text-muted-foreground">
              Role: {settings.profile.role} (managed by your workspace)
            </p>
          </div>

          <div>
            <Label htmlFor="profile-email" className="mb-1.5">
              Email
            </Label>
            <Input
              id="profile-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'profile-email-error' : undefined}
            />
            <FieldError id="profile-email-error" message={errors.email?.message} />
          </div>

          <p className="text-[12px] leading-relaxed text-muted-foreground">
            Your initials and name appear in the workspace header and activity notifications.
          </p>
        </CardContent>
        <SaveFooter isDirty={isDirty} isSubmitting={isSubmitting} />
      </form>
    </Card>
  )
}

/* --------------------------- Notifications --------------------------- */

const notificationsSchema = z.object({
  processingCompleted: z.boolean(),
  reconciliationCompleted: z.boolean(),
  processingFailures: z.boolean(),
})

type NotificationValues = z.infer<typeof notificationsSchema>

const NOTIFICATION_ROWS: Array<{
  name: keyof NotificationValues
  title: string
  description: string
}> = [
  {
    name: 'processingCompleted',
    title: 'Processing completed',
    description: 'Get notified when a CSV import, export or report job finishes.',
  },
  {
    name: 'reconciliationCompleted',
    title: 'Reconciliation completed',
    description: 'Get notified when a reconciliation run produces its results.',
  },
  {
    name: 'processingFailures',
    title: 'Processing failures',
    description: 'Get notified when a job fails or a file is rejected during validation.',
  },
]

export function NotificationSettingsCard() {
  const { settings, updateSettings } = useWorkspace()
  const {
    control,
    handleSubmit,
    reset,
    formState: { isDirty, isSubmitting },
  } = useForm<NotificationValues>({
    resolver: zodResolver(notificationsSchema),
    defaultValues: settings.notifications,
  })

  useEffect(() => reset(settings.notifications), [reset, settings.notifications])

  const onSubmit = async (values: NotificationValues) => {
    try {
      await updateSettings({ notifications: values })
      reset(values)
      toast.success('Notification preferences saved', { description: 'Your alert settings have been updated.' })
    } catch (error) {
      toast.error('Could not save notification preferences', {
        description: error instanceof Error ? error.message : 'Please try again.',
      })
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit(onSubmit)} noValidate>
        <CardHeader className="pb-4">
          <div>
            <CardTitle>Notifications</CardTitle>
            <CardDescription>Choose which operational events alert you in the workspace.</CardDescription>
          </div>
        </CardHeader>
        <CardContent className="divide-y divide-border/70 pb-2">
          {NOTIFICATION_ROWS.map((row) => (
            <Controller
              key={row.name}
              control={control}
              name={row.name}
              render={({ field }) => (
                <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-3">
                  <div className="min-w-0">
                    <label htmlFor={`notification-${row.name}`} className="block cursor-pointer text-[13px] font-medium text-foreground">
                      {row.title}
                    </label>
                    <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted-foreground">{row.description}</p>
                  </div>
                  <Switch
                    id={`notification-${row.name}`}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label={row.title}
                    className="mt-0.5 shrink-0"
                  />
                </div>
              )}
            />
          ))}
        </CardContent>
        <SaveFooter isDirty={isDirty} isSubmitting={isSubmitting} />
      </form>
    </Card>
  )
}
