import { Routes, Route } from 'react-router-dom'
import Sidebar        from '../components/Sidebar'
import DashboardHome  from './DashboardHome'
import SkinCancerPage from './SkinCancerPage'
import CDSSPage       from './CDSSPage'
import AuditLogPage   from './AuditLogPage'

export default function Dashboard() {
  return (
    <div className="flex min-h-screen mesh-bg">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <Routes>
          <Route index       element={<DashboardHome />} />
          <Route path="skin" element={<SkinCancerPage />} />
          <Route path="cdss" element={<CDSSPage />} />
          <Route path="audit" element={<AuditLogPage />} />
        </Routes>
      </main>
    </div>
  )
}
