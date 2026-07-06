import { useEffect, useState } from 'react';
import ApiService from '../services/api-service';
import Loading from '../Components/Shared/Loading';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from '../app/store';
import type { PayrollRow, ListResponse } from '../types';
import { showSnackbar } from '../features/snackbar/snackbarSlice';

export default function PayrollPage() {
  const roles = useSelector((s: RootState) => s.auth.roles);
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<PayrollRow[]>([]);
  const [myItems, setMyItems] = useState<PayrollRow[]>([]);
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [status, setStatus] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const res: ListResponse<PayrollRow> = await ApiService.getInstance().listPayrolls({ periodStart: start ? Math.floor(new Date(start).getTime()/1000) : undefined, periodEnd: end ? Math.floor(new Date(end).getTime()/1000) : undefined, status: status || undefined, offset: 0, limit: 100 });
      setItems(res.items ?? []);
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to load payrolls', severity: 'error' })); }
    try {
      const resMy: ListResponse<PayrollRow> = await ApiService.getInstance().listMyPayrolls({ offset: 0, limit: 100 });
      setMyItems(resMy.items ?? []);
    } catch { setMyItems([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { void load(); }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Payroll</h1>
          <p className="text-sm text-gray-500">Generate and view payroll records</p>
        </div>
        {roles.canHR && <GeneratePayrollButton onDone={load} />}
      </div>

      <div className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-4">
        <input type="date" value={start} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setStart(e.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <input type="date" value={end} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setEnd(e.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm" />
        <select value={status} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setStatus(e.target.value)} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm">
          <option value="">All Status</option>
          <option value="GENERATED">GENERATED</option>
          <option value="PAID">PAID</option>
        </select>
        <button onClick={() => void load()} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Apply Filters</button>
      </div>

      {loading ? <Loading text="Loading payrolls..." /> : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3"><h2 className="text-sm font-semibold">All Payrolls</h2></div>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">ID</th>
                  <th className="px-4 py-3">Employee</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Net</th>
                  <th className="px-4 py-3">Status</th>
                  {roles.canHR && <th className="px-4 py-3">Actions</th>}
                </tr>
              </thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.Id} className="border-t border-gray-100">
                    <td className="px-4 py-3">{p.Id}</td>
                    <td className="px-4 py-3">{p.EmployeeId}</td>
                    <td className="px-4 py-3">{new Date(p.PeriodStart*1000).toLocaleDateString()} - {new Date(p.PeriodEnd*1000).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{p.NetPay}</td>
                    <td className="px-4 py-3">{p.Status}</td>
                    {roles.canHR && (
                      <td className="px-4 py-3">
                        {p.Status !== 'PAID' && <MarkPaidButton id={p.Id} onDone={load} />}
                      </td>
                    )}
                  </tr>
                ))}
                {items.length === 0 && <tr><td colSpan={roles.canHR ? 6 : 5} className="px-4 py-6 text-center text-gray-500">No payrolls</td></tr>}
              </tbody>
            </table>
          </div>

          <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3"><h2 className="text-sm font-semibold">My Payrolls</h2></div>
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50 text-gray-600">
                <tr>
                  <th className="px-4 py-3">ID</th><th className="px-4 py-3">Period</th><th className="px-4 py-3">Net</th><th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {myItems.map((p) => (
                  <tr key={p.Id} className="border-t border-gray-100">
                    <td className="px-4 py-3">{p.Id}</td>
                    <td className="px-4 py-3">{new Date(p.PeriodStart*1000).toLocaleDateString()} - {new Date(p.PeriodEnd*1000).toLocaleDateString()}</td>
                    <td className="px-4 py-3">{p.NetPay}</td>
                    <td className="px-4 py-3">{p.Status}</td>
                  </tr>
                ))}
                {myItems.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-gray-500">No payrolls</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

function GeneratePayrollButton({ onDone }: { onDone: () => void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [period, setPeriod] = useState({ start: '', end: '' });
  const dispatch = useDispatch();

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault(); setBusy(true);
    try {
      await ApiService.getInstance().generatePayroll({ periodStart: Math.floor(new Date(period.start).getTime()/1000), periodEnd: Math.floor(new Date(period.end).getTime()/1000) });
      dispatch(showSnackbar({ message: 'Payroll generated', severity: 'success' })); setOpen(false); onDone();
    } catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to generate', severity: 'error' })); }
    finally { setBusy(false); }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700">Generate</button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold">Generate Payroll</h3><button onClick={() => setOpen(false)} className="text-gray-500">Close</button></div>
            <form onSubmit={submit} className="space-y-3">
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={period.start} onChange={(e) => setPeriod({ ...period, start: e.target.value })} required />
              <input className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" type="date" value={period.end} onChange={(e) => setPeriod({ ...period, end: e.target.value })} required />
              <div className="flex justify-end gap-2 pt-2"><button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-gray-200 px-4 py-2 text-sm">Cancel</button><button type="submit" disabled={busy} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50">{busy ? 'Processing...' : 'Generate'}</button></div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

function MarkPaidButton({ id, onDone }: { id: number; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const dispatch = useDispatch();
  const click = async () => {
    setBusy(true);
    try { await ApiService.getInstance().markPayrollPaid({ payrollId: id }); dispatch(showSnackbar({ message: 'Marked as paid', severity: 'success' })); onDone(); }
    catch (e: any) { dispatch(showSnackbar({ message: e?.message ?? 'Failed to mark paid', severity: 'error' })); }
    finally { setBusy(false); }
  };
  return <button onClick={click} disabled={busy} className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm hover:bg-gray-50 disabled:opacity-50">Mark Paid</button>;
}
