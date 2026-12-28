import { Link } from 'react-router-dom'
import { CircleHelp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/shared/EmptyState'

export default function NotFound() {
  return (
    <div className="card-surface">
      <EmptyState
        icon={CircleHelp}
        title="Page not found"
        description="The page you are looking for does not exist or has moved. Use the navigation to continue working in FinTrack."
        action={
          <Button asChild size="sm">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        }
      />
    </div>
  )
}
