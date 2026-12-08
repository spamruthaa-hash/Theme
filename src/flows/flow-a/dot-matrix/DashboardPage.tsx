import type { PageProps } from '../../../prototype/registry'
import DashboardShell from './DashboardShell'
import './DashboardPage.css'

export default function DashboardPage(_props: PageProps) {
  return (
    <div className="dm-dashboard-page">
      <DashboardShell />
    </div>
  )
}
