import { Toaster as Sonner, type ToasterProps } from 'sonner'

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      closeButton={false}
      toastOptions={{
        duration: 4200,
        classNames: {
          toast:
            'group !rounded-xl !border !border-border !bg-card !text-foreground !shadow-[0_10px_30px_rgba(16,24,40,0.12),0_2px_8px_rgba(16,24,40,0.06)] !text-[13px] !gap-2.5 !px-4 !py-3',
          title: '!text-[13px] !font-medium !text-foreground',
          description: '!text-[12.5px] !text-muted-foreground',
          actionButton: '!rounded-md !bg-primary !text-primary-foreground !text-xs !font-medium !px-2.5 !h-7',
          cancelButton: '!rounded-md !bg-secondary !text-foreground !text-xs !font-medium !px-2.5 !h-7',
          success: '[&_[data-icon]]:!text-success',
          error: '[&_[data-icon]]:!text-danger',
          info: '[&_[data-icon]]:!text-primary',
          warning: '[&_[data-icon]]:!text-warning',
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
