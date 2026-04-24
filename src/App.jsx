import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { isAdminAuthenticated } from './auth'
import AdminLayout from './layouts/AdminLayout'
import DashboardOverview from './pages/admin/DashboardOverview'
import DataLogs from './pages/admin/DataLogs'
import GenerateReports from './pages/admin/GenerateReports'
import RegisterPlateNumber from './pages/admin/RegisterPlateNumber'
import Monitoring from './pages/admin/Monitoring'
import Settings from './pages/admin/Settings'
import LoginPage from './pages/LoginPage'

function ProtectedAdminLayout() {
  if (!isAdminAuthenticated()) {
    return <Navigate to="/" replace />
  }
  return <AdminLayout />
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<LoginPage />} />
      <Route path="/admin" element={<ProtectedAdminLayout />}>
        <Route index element={<Navigate to="/admin/overview" replace />} />
        <Route path="overview" element={<DashboardOverview />} />
        <Route path="monitoring" element={<Monitoring />} />
        <Route path="logs" element={<DataLogs />} />
        <Route path="reports" element={<GenerateReports />} />
        <Route path="register" element={<RegisterPlateNumber />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
