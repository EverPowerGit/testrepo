import { Outlet, Link, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { type RootState } from '../../app/store';
import { logout } from '../../features/auth/authSlice';

export default function Layout() {
  const dispatch = useDispatch();
  const { roles, address } = useSelector((s: RootState) => s.auth);
  const loc = useLocation();
  const navLink = (to: string, label: string) => (
    <Link to={to} className={`px-3 py-2 rounded-lg text-sm font-medium ${loc.pathname === to ? 'bg-gray-100 text-gray-900' : 'text-gray-600 hover:text-gray-900'}`}>{label}</Link>
  );

  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <header className="bg-white shadow-sm">
        <nav className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <Link to="/" className="text-xl font-bold text-gray-900">EverHR Ledger</Link>
          <div className="flex items-center gap-2">
            {navLink('/', 'Dashboard')}
            {navLink('/employees', 'Employees')}
            {roles.canHR && navLink('/departments', 'Departments')}
            {navLink('/leave', 'Leave')}
            {roles.canHR && navLink('/attendance', 'Attendance')}
            {navLink('/payroll', 'Payroll')}
          </div>
          <div className="flex items-center gap-3">
            <div className="text-xs text-gray-500 text-right">
              <div className="font-mono truncate max-w-[200px]">{address ?? 'Not connected'}</div>
              <div>
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-semibold text-blue-700">{roles.canHR ? 'HR_ADMIN' : roles.isManager ? 'MANAGER' : 'EMPLOYEE'}</span>
              </div>
            </div>
            <button onClick={() => dispatch(logout())} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50">Logout</button>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="bg-gray-100 py-6 text-center text-sm text-gray-600">© {new Date().getFullYear()} EverHR Ledger. All rights reserved.</footer>
    </div>
  );
}
