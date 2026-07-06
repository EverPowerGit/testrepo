import { useEffect, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import type { ContractEvent, Employee, Department, LeaveRequest, PayrollRow, ListResponse } from '../types';

export default function DashboardPage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const [loading, setLoading] = useState(true);
  const [activeEmployees, setActiveEmployees] = useState(0);
  const [departments, setDepartments] = useState<number | null>(null);
  const [pendingLeaves, setPendingLeaves] = useState(0);
  const [payrolls, setPayrolls] = useState(0);
  const [events, setEvents] = useState<ContractEvent[]>([]);

  useEffect(() => {
    const unsub = ApiService.getInstance().subscribeEvents((ev) => {
      setEvents((prev) => [ev, ...prev].slice(0, 15));
    });
    setEvents(ApiService.getInstance().getPublicKeyHex() ? ApiService.getInstance().getPublicKeyHex() && [] || [] : []);
    return () => unsub();
  }, []);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const empRes = await ApiService.getInstance().listEmployees({ offset: 0, limit: 100 });
        const actives = (empRes.items ?? []).filter((e: Employee) => e.Status === 'ACTIVE').length;
        setActiveEmployees(actives);
      } catch {
        setActiveEmployees(0);
      }
      try {
        const leaveRes = await ApiService.getInstance().listLeaveRequests({ status: 'PENDING', offset: 0, limit: 100 });
        setPendingLeaves((leaveRes.items ?? []).length);
      } catch { setPendingLeaves(0); }
      try {
        const p = await ApiService.getInstance().listPayrolls({ offset: 0, limit: 1 });
        setPayrolls((p.items ?? []).length);
      } catch { setPayrolls(0); }
      if (roles.canHR) {
        try {
          const d: ListResponse<Department> = await ApiService.getInstance().listDepartments({ offset: 0, limit: 100 });
          setDepartments((d.items ?? []).length);
        } catch { setDepartments(null); }
      }
      setLoading(false);
    };
    void load();
  }, [roles.canHR]);

  if (loading) return <Loading text="Loading dashboard..." />;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-sm text-gray-500">Overview of your HR system</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Active Employees" value={activeEmployees} color="bg-emerald-50 text-emerald-700" />
        {roles.canHR && <StatCard title="Departments" value={departments ?? '-'} color="bg-indigo-50 text-indigo-700" />}
        <StatCard title="Pending Leaves" value={pendingLeaves} color="bg-amber-50 text-amber-700" />
        <StatCard title="Payrolls" value={payrolls} color="bg-blue-50 text-blue-700" />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Recent Events</h2>
          {events.length === 0 ? (
            <p className="text-sm text-gray-500">No recent events</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {events.map((e, idx) => (
                <li key={idx} className="py-2 text-sm">
                  <span className="font-mono text-gray-700">{e.type}</span>
                  {Object.entries(e).filter(([k]) => k !== 'type').map(([k, v]) => (
                    <span key={k} className="ml-2 text-gray-500">{k}: {String(v)}</span>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-3">
            <a href="/employees" className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center hover:bg-gray-100">Manage Employees</a>
            {roles.canHR && <a href="/departments" className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center hover:bg-gray-100">Manage Departments</a>}
            <a href="/leave" className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center hover:bg-gray-100">Process Leaves</a>
            <a href="/payroll" className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-center hover:bg-gray-100">Run Payroll</a>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ title, value, color }: { title: string; value: number | string; color: string }) {
  return (
    <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm">
      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">{title}</p>
      <p className={`mt-1 text-3xl font-bold ${color}`}>{value}</p>
    </div>
  );
}
