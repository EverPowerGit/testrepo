import { useEffect, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import type { LeaveRequest, LeaveStatus, ListResponse } from '../types';
import { showSnackbar } from '../features/snackbar/snackbarSlice';

export default function LeavePage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'' | LeaveStatus>('');
  const [employeeId, setEmployeeId] = useState<number | ''>('');
  const [items, setItems] = useState<LeaveRequest[]>([]);

  const load = async () => {
    setLoading(true);
    try {
      const res: ListResponse<LeaveRequest> = await ApiService.getInstance().listLeaveRequests({ status: statusFilter || undefined, employeeId: employeeId === '' ? undefined : employeeId, offset: 0, limit: 100 });
      setItems(res.items ?? []);
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to load leave requests', severity: 'error' })); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
          <p className="text-sm text-gray-500">Submit, review, and manage leave requests</p>
        </div>
        <SubmitLeaveButton onDone={load} />
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        <select value={statusFilter} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatusFilter(e.target.value as '' | LeaveStatus)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm">
          <option value="">All Status</option>
          <option value="PENDING">PENDING</option>
          <option value="APPROVED">APPROVED</option>
          <option value="REJECTED">REJECTED</option>
          <option value="CANCELED">CANCELED</option>
        </select>
        <input type="number" value={employeeId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmployeeId(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Employee ID" className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <button onClick={() => void load()} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Apply Filters</button>
      </div>

      {loading ? <Loading text="Loading leave requests..." /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Period</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.Id} className="border-t border-gray-100">
                  <td className="px-4 py-3">{r.Id}</td>
                  <td className="px-4 py-3">{r.EmployeeId}</td>
                  <td className="px-4 py-3">{new Date(r.StartDate*1000).toLocaleDateString()} - {new Date(r.EndDate*1000).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{r.LeaveType}</td>
                  <td className="px-4 py-3">{r.Status}</td>
                  <td className="px-4 py-3 flex gap-2">
                    {r.Status === 'PENDING' && <CancelButton id={r.Id} onDone={load} />}
                    {r.Status === 'PENDING' && (roles.canHR || roles.isManager) && (
                      <>
                        <ApproveButton id={r.Id} onDone={load} />
                        <RejectButton id={r.Id} onDone={load} />
                      </>
                    )}
                  </td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-500">No leave requests</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SubmitLeaveButton({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ employeeId: '', start: '', end: '', type: 'ANNUAL', reason: '' });
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try {
      await ApiService.getInstance().submitLeave({ employeeId: Number(form.employeeId), startDate: Math.floor(new Date(form.start).getTime()/1000), endDate: Math.floor(new Date(form.end).getTime()/1000), leaveType: form.type, reason: form.reason.trim() });
      dispatch(showSnackbar({ message: 'Leave submitted', severity: 'success' })); setOpen(false); onDone();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to submit leave (ensure you are the employee owner)', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Submit Leave</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Submit Leave</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="grid grid-cols-2 gap-3">
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" placeholder="Employee ID" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} required />
              <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                <option value="ANNUAL">ANNUAL</option><option value="SICK">SICK</option><option value="UNPAID">UNPAID</option><option value="OTHER">OTHER</option>
              </select>
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} required />
              <input className="col-span-2 rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Reason" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required />
              <div className="col-span-2 flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? 'Submitting...' : 'Submit'}</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function CancelButton({ id, onDone }: { id: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const click = async () => {
    setBusy(true);
    try { await ApiService.getInstance().cancelLeave({ requestId: id }); dispatch(showSnackbar({ message: 'Leave canceled', severity: 'success' })); onDone(); }
    catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to cancel', severity: 'error' })); }
    finally { setBusy(false); }
  };
  return <button onClick={click} disabled={busy} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50">Cancel</button>;
}
function ApproveButton({ id, onDone }: { id: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const click = async () => {
    setBusy(true);
    try { await ApiService.getInstance().approveLeave({ requestId: id }); dispatch(showSnackbar({ message: 'Leave approved', severity: 'success' })); onDone(); }
    catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to approve', severity: 'error' })); }
    finally { setBusy(false); }
  };
  return <button onClick={click} disabled={busy} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50">Approve</button>;
}
function RejectButton({ id, onDone }: { id: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try { await ApiService.getInstance().rejectLeave({ requestId: id, reason: reason.trim() }); dispatch(showSnackbar({ message: 'Leave rejected', severity: 'success' })); setOpen(false); onDone(); }
    catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to reject', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50">Reject</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Reject Leave</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="space-y-3">
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} required />
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50">Reject</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
