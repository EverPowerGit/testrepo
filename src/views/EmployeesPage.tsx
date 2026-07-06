import { useEffect, useMemo, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useSelector, useDispatch } from 'react-redux';
import type { RootState } from '../app/store';
import type { Employee, EmployeeStatus, ListResponse } from '../types';
import { showSnackbar } from '../features/snackbar/snackbarSlice';

export default function EmployeesPage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Employee[]>([]);
  const [departmentId, setDepartmentId] = useState<number | ''>('');
  const [status, setStatus] = useState<'' | EmployeeStatus>('');

  const load = async () => {
    setLoading(true);
    try {
      const res: ListResponse<Employee> = await ApiService.getInstance().listEmployees({ departmentId: departmentId === '' ? undefined : departmentId, status: status || undefined, offset: 0, limit: 100 });
      setItems(res.items ?? []);
    } catch (e: any) {
      dispatch(showSnackbar({ message: e?.message ?? 'Failed to load employees', severity: 'error' }));
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const filtered = useMemo(() => items, [items]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Employees</h1>
          <p className="text-sm text-gray-500">List and manage employees</p>
        </div>
        {roles.canHR && <AddEmployeeButton onAdded={load} />}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <input type="number" value={departmentId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDepartmentId(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Department ID" className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <select value={status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatus(e.target.value as '' | EmployeeStatus)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm">
          <option value="">All Status</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="SUSPENDED">SUSPENDED</option>
          <option value="TERMINATED">TERMINATED</option>
        </select>
        <button onClick={() => void load()} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Apply Filters</button>
      </div>

      {loading ? <Loading text="Loading employees..." /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Dept</th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Status</th>
                {roles.canHR && <th className="px-4 py-3">Actions</th>}
              </tr>
            </thead>
            <tbody>
              {filtered.map((e) => (
                <tr key={e.Id} className="border-t border-gray-100">
                  <td className="px-4 py-3">{e.Id}</td>
                  <td className="px-4 py-3">{e.FullName}</td>
                  <td className="px-4 py-3">{e.Email}</td>
                  <td className="px-4 py-3">{e.DepartmentId}</td>
                  <td className="px-4 py-3">{e.Position}</td>
                  <td className="px-4 py-3">{e.Status}</td>
                  {roles.canHR && (
                    <td className="px-4 py-3">
                      <DeactivateButton id={e.Id} onDone={load} disabled={e.Status !== 'ACTIVE'} />
                    </td>
                  )}
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={roles.canHR ? 7 : 6} className="px-4 py-6 text-center text-gray-500">No employees found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AddEmployeeButton({ onAdded }: { onAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    accountAddress: '', fullName: '', email: '', departmentId: '', position: '', managerAddress: '', startDate: '', salary: '',
  });

  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await ApiService.getInstance().addEmployee({
        accountAddress: form.accountAddress.trim(),
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        departmentId: Number(form.departmentId),
        position: form.position.trim(),
        managerAddress: form.managerAddress.trim(),
        startDate: Math.floor(new Date(form.startDate).getTime()/1000),
        salary: Number(form.salary),
      });
      dispatch(showSnackbar({ message: 'Employee added', severity: 'success' }));
      setOpen(false);
      onAdded();
    } catch (e: any) {
      const msg = e?.message ?? 'Failed to add employee';
      dispatch(showSnackbar({ message: msg, severity: 'error' }));
    } finally { setSubmitting(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Add Employee</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">New Employee</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="grid grid-cols-2 gap-3">
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="XRPL Address" value={form.accountAddress} onChange={(e) => setForm({ ...form, accountAddress: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Department ID" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Position" value={form.position} onChange={(e) => setForm({ ...form, position: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Manager XRPL Address" value={form.managerAddress} onChange={(e) => setForm({ ...form, managerAddress: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" placeholder="Salary" value={form.salary} onChange={(e) => setForm({ ...form, salary: e.target.value })} required />
              <div className="col-span-2 flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button>
                <button type="submit" disabled={submitting} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{submitting ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function DeactivateButton({ id, onDone, disabled }: { id: number; onDone: () => void; disabled?: boolean }) {
  const dispatch = useDispatch();
  const [busy, setBusy] = useState(false);
  const click = async () => {
    setBusy(true);
    try {
      await ApiService.getInstance().deactivateEmployee({ employeeId: id });
      dispatch(showSnackbar({ message: 'Employee deactivated', severity: 'success' }));
      onDone();
    } catch (e: any) {
      const msg = e?.message ?? 'Failed to deactivate';
      dispatch(showSnackbar({ message: msg, severity: 'error' }));
    } finally { setBusy(false); }
  };
  return (
    <button onClick={click} disabled={busy || disabled} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50">Deactivate</button>
  );
}
