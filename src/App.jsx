import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import { isAdminAuthenticated } from './auth'
import AdminLayout from './layouts/AdminLayout'
import DashboardOverview from './pages/admin/DashboardOverview'
import DataLogs from './pages/admin/DataLogs'
import GenerateReports from './pages/admin/GenerateReports'
import RegisterPlateNumber from './pages/admin/RegisterPlateNumber'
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
        <Route path="logs" element={<DataLogs />} />
        <Route path="reports" element={<GenerateReports />} />
        <Route path="register" element={<RegisterPlateNumber />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
