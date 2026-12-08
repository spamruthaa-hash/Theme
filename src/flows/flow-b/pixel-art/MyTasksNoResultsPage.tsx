import type { PageProps } from '../../../prototype/registry'
import DashboardShell from '../../flow-a/dot-matrix/DashboardShell'
import '../../flow-a/dot-matrix/DashboardPage.css'

export default function PixelArtMyTasksNoResultsPage({ onNavigate }: PageProps) {
  return (
    <div className="dm-dashboard-page">
      <DashboardShell view="tasks-no-results" onNavigate={onNavigate} />
    </div>
  )
}
