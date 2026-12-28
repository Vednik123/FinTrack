import { useState } from 'react'
import { PageHeader } from '@/components/shared/PageHeader'
import { JobsTable } from '@/components/jobs/JobsTable'
import { JobDrawer } from '@/components/jobs/JobDrawer'
import { useWorkspace } from '@/hooks/useWorkspace'
import type { ProcessingJob } from '@/types'

export default function Jobs() {
  const { jobs } = useWorkspace()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  const selected = jobs.find((job) => job.id === selectedId) ?? null

  const handleSelect = (job: ProcessingJob) => {
    setSelectedId(job.id)
    setDrawerOpen(true)
  }

  return (
    <>
      <PageHeader
        title="Processing Jobs"
        description="Monitor CSV imports and background transaction processing."
      />

      <JobsTable onSelect={handleSelect} />

      <JobDrawer job={selected} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  )
}
