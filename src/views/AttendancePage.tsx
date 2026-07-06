import { useEffect, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import type { AttendanceRecord, ListResponse } from '../types';
import { showSnackbar } from '../features/snackbar/snackbarSlice';

export default function AttendancePage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<AttendanceRecord[]>([]);
  const [employeeId, setEmployeeId] = useState<number | ''>('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res: ListResponse<AttendanceRecord> = await ApiService.getInstance().listAttendance({ employeeId: employeeId === '' ? undefined : employeeId, startDate: start ? Math.floor(new Date(start).getTime()/1000) : undefined, endDate: end ? Math.floor(new Date(end).getTime()/1000) : undefined, offset: 0, limit: 200 });
      setItems(res.items ?? []);
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to load attendance', severity: 'error' })); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  const exportCSV = () => {
    const rows = [['Id','EmployeeId','Date','Status','CheckIn','CheckOut','Notes'], ...items.map(r => [r.Id, r.EmployeeId, new Date(r.DateTs*1000).toISOString(), r.Status, r.CheckInTime ?? '', r.CheckOutTime ?? '', r.Notes ?? ''])];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'attendance.csv'; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Attendance</h1>
          <p className="text-sm text-gray-500">Record and view attendance</p>
        </div>
        <div className="flex gap-2">
          {roles.canHR && <RecordAttendanceButton onDone={load} />}
          <button onClick={exportCSV} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm hover:bg-gray-50">Export CSV</button>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
        <input type="number" value={employeeId} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEmployeeId(e.target.value === '' ? '' : Number(e.target.value))} placeholder="Employee ID" className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <input type="date" value={start} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStart(e.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <input type="date" value={end} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEnd(e.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <button onClick={() => void load()} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Apply Filters</button>
      </div>

      {loading ? <Loading text="Loading attendance..." /> : (
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 text-gray-600">
              <tr>
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Employee</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">CheckIn</th>
                <th className="px-4 py-3">CheckOut</th>
              </tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.Id} className="border-t border-gray-100">
                  <td className="px-4 py-3">{r.Id}</td>
                  <td className="px-4 py-3">{r.EmployeeId}</td>
                  <td className="px-4 py-3">{new Date(r.DateTs*1000).toLocaleDateString()}</td>
                  <td className="px-4 py-3">{r.Status}</td>
                  <td className="px-4 py-3">{r.CheckInTime ?? ''}</td>
                  <td className="px-4 py-3">{r.CheckOutTime ?? ''}</td>
                </tr>
              ))}
              {items.length === 0 && <tr><td colSpan={6} className="px-4 py-6 text-center text-gray-500">No records</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function RecordAttendanceButton({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ employeeId: '', date: '', status: 'PRESENT', checkIn: '', checkOut: '', notes: '' });
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try {
      await ApiService.getInstance().recordAttendance({ employeeId: Number(form.employeeId), date: Math.floor(new Date(form.date).getTime()/1000), status: form.status, checkInTime: form.checkIn ? Number(form.checkIn) : undefined, checkOutTime: form.checkOut ? Number(form.checkOut) : undefined, notes: form.notes || undefined });
      dispatch(showSnackbar({ message: 'Attendance recorded', severity: 'success' })); setOpen(false); onDone();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to record attendance', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Record Attendance</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Record Attendance</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="grid grid-cols-2 gap-3">
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" placeholder="Employee ID" value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} required />
              <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="PRESENT">PRESENT</option><option value="ABSENT">ABSENT</option><option value="REMOTE">REMOTE</option><option value="HOLIDAY">HOLIDAY</option>
              </select>
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} required />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" placeholder="Check-in (ts)" value={form.checkIn} onChange={(e) => setForm({ ...form, checkIn: e.target.value })} />
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm" type="number" placeholder="Check-out (ts)" value={form.checkOut} onChange={(e) => setForm({ ...form, checkOut: e.target.value })} />
              <input className="col-span-2 rounded-xl border border-gray-200 px-3 py-2 text-sm" placeholder="Notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              <div className="col-span-2 flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? 'Recording...' : 'Record'}</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
