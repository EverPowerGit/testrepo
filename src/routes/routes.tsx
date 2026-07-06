import { Routes, Route } from 'react-router-dom';
import Layout from '../Components/Layout/Layout';
import NotFound from '../Components/Shared/NotFound';
import DashboardPage from '../views/DashboardPage';
import EmployeesPage from '../views/EmployeesPage';
import DepartmentsPage from '../views/DepartmentsPage';
import LeavePage from '../views/LeavePage';
import AttendancePage from '../views/AttendancePage';
import PayrollPage from '../views/PayrollPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Layout />}>        
        <Route index element={<DashboardPage />} />
        <Route path="/employees" element={<EmployeesPage />} />
        <Route path="/departments" element={<DepartmentsPage />} />
        <Route path="/leave" element={<LeavePage />} />
        <Route path="/attendance" element={<AttendancePage />} />
        <Route path="/payroll" element={<PayrollPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
