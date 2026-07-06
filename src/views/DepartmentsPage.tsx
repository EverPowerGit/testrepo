import { useEffect, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import type { Department, ListResponse } from '../types';
import { showSnackbar } from '../features/snackbar/snackbarSlice';

export default function DepartmentsPage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<Department[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const res: ListResponse<Department> = await ApiService.getInstance().listDepartments({ offset: 0, limit: 100 });
      setItems(res.items ?? []);
    } catch (e: any) {
      const msg = e?.message ?? 'Access denied or failed to load departments';
      dispatch(showSnackbar({ message: msg, severity: 'error' }));
    } finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  if (!roles.canHR) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center text-gray-500">You do not have permission to manage departments.</div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Departments</h1>
          <p className="text-sm text-gray-500">Manage departments and managers</p>
        </div>
        <CreateDepartment onCreated={load} />
      </div>

      {loading ? <Loading text="Loading departments..." /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Manager</th>
                <th className="px-4 py-3">Active</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((d) => (
                <tr key={d.Id} className="border-t border-gray-100">
                  <td className="px-4 py-3">{d.Id}</td>
                  <td className="px-4 py-3">{d.Name}</td>
                  <td className="px-4 py-3">{d.ManagerAddress}</td>
                  <td className="px-4 py-3">{d.Active === 1 ? 'Yes' : 'No'}</td>
                  <td className="px-4 py-3 flex gap-2">
                    <EditDepartment dept={d} onUpdated={load} />
                    <ToggleActive dept={d} onUpdated={load} />
                  </td>
                </tr>
              ))}
              {items.length === 0 && (
                <tr><td colSpan={5} className="px-4 py-6 text-center text-gray-500">No departments</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CreateDepartment({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', managerAddress: '' });
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try {
      await ApiService.getInstance().createDepartment({ name: form.name.trim(), description: form.description.trim(), managerAddress: form.managerAddress.trim() });
      dispatch(showSnackbar({ message: 'Department created', severity: 'success' }));
      setOpen(false); onCreated();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to create', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Create Department</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">New Department</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="space-y-3">
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Manager XRPL Address" value={form.managerAddress} onChange={(e) => setForm({ ...form, managerAddress: e.target.value })} required />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function EditDepartment({ dept, onUpdated }: { dept: Department; onUpdated: () => void }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: dept.Name, description: dept.Description ?? '', managerAddress: dept.ManagerAddress ?? '' });
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try {
      await ApiService.getInstance().updateDepartment({ departmentId: dept.Id, name: form.name, description: form.description, managerAddress: form.managerAddress });
      dispatch(showSnackbar({ message: 'Department updated', severity: 'success' })); setOpen(false); onUpdated();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to update', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50">Edit</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Edit Department</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="space-y-3">
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Manager XRPL Address" value={form.managerAddress} onChange={(e) => setForm({ ...form, managerAddress: e.target.value })} />
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button>
                <button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function ToggleActive({ dept, onUpdated }: { dept: Department; onUpdated: () => void }) {
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const click = async () => {
    setBusy(true);
    try {
      await ApiService.getInstance().setDepartmentActive({ departmentId: dept.Id, active: dept.Active === 0 });
      dispatch(showSnackbar({ message: 'Status updated', severity: 'success' })); onUpdated();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to update', severity: 'error' })); }
    finally { setBusy(false); }
  };
  return (
    <button onClick={click} disabled={busy} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50">{dept.Active === 1 ? 'Deactivate' : 'Activate'}</button>
  );
}
