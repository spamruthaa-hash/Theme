import type { PageProps } from '../../../prototype/registry'
import DashboardShell from '../../flow-a/dot-matrix/DashboardShell'
import '../../flow-a/dot-matrix/DashboardPage.css'

export default function PixelArtDashboardPage({ onNavigate }: PageProps) {
  return (
    <div className="dm-dashboard-page">
      <DashboardShell
        decoration="pixel-christmas"
        onNavigate={onNavigate}
      />
    </div>
  )
}
