import { PageHeader } from '@/components/shared/PageHeader'
import {
  GeneralSettingsCard,
  NotificationSettingsCard,
  ProfileSettingsCard,
  ReconciliationSettingsCard,
} from '@/components/settings/SettingsCards'

export default function Settings() {
  return (
    <>
      <PageHeader title="Settings" description="Configure your FinTrack workspace." />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <GeneralSettingsCard />
        <ReconciliationSettingsCard />
        <ProfileSettingsCard />
        <NotificationSettingsCard />
      </div>
    </>
  )
}
