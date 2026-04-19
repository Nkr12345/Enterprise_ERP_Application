import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const MODE_ICON = { Cash:'💵', Cheque:'📄', NEFT:'🏦', RTGS:'🏦', IMPS:'📱', UPI:'📲', Card:'💳', Other:'💰' };
const fmtAmt  = n => `₹ ${Number(n||0).toLocaleString('en-IN')}`;
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : '—';

export default function PaymentList() {
  const [mode,   setMode]   = useState('');
  const [page,   setPage]   = useState(1);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ client_id:'', invoice_id:'', amount:'', payment_date: new Date().toISOString().split('T')[0], payment_mode:'NEFT', payment_reference:'', notes:'' });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['payments', mode, page],
    queryFn:  () => api.get('/payments', { params: { mode, page, per_page: 10 } }).then(r => r.data),
    keepPreviousData: true,
  });
  const { data: statsData } = useQuery({
    queryKey: ['payment-stats'],
    queryFn:  () => api.get('/payments/stats').then(r => r.data.data),
  });
  const { data: clientsData } = useQuery({
    queryKey: ['clients-dd'],
    queryFn:  () => api.get('/clients', { params: { per_page: 200 } }).then(r => r.data.data),
  });

  const payments = data?.data || [];
  const total    = data?.meta?.pagination?.total || 0;
  const pages    = data?.meta?.pagination?.total_pages || 1;

  const handleRecord = async () => {
    if (!form.client_id || !form.amount || !form.payment_mode) { toast.error('Fill required fields'); return; }
    try {
      await api.post('/payments', form);
      toast.success(`Payment of ${fmtAmt(form.amount)} recorded!`);
      refetch();
      setShowForm(false);
    } catch (e) { toast.error(e.response?.data?.error?.message || 'Failed'); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Payments</h1>
          <p className="text-sm text-gray-400 mt-0.5">{total} payment records</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
          <button className="btn-gold text-sm px-4 py-2" onClick={() => setShowForm(true)}>+ Record Payment</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'Collected This Month', val: fmtAmt(statsData?.this_month_collected), color: '#1A7A4A' },
          { label: 'Cheque Bounces',       val: statsData?.bounced_this_month || 0,      color: '#C0392B' },
          { label: 'Total Payments',       val: total,                                    color: '#0F1F3D' },
          { label: 'UPI Receipts',         val: (statsData?.by_mode || []).find(m=>m.payment_mode==='UPI')?.count || 0, color: '#C8A84B' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-4" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor: color }}>
            <div className="font-display text-xl text-navy-900">{val}</div>
            <div className="text-xs text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {/* Mode breakdown */}
      {statsData?.by_mode?.length > 0 && (
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">Collection by Mode — This Month</div>
          <div className="grid grid-cols-4 gap-3">
            {(statsData.by_mode || []).map(m => (
              <div key={m.payment_mode} className="bg-gray-50 rounded-xl p-3 text-center">
                <div className="text-2xl mb-1">{MODE_ICON[m.payment_mode] || '💰'}</div>
                <div className="font-mono font-bold text-navy-900 text-sm">{fmtAmt(m.total)}</div>
                <div className="text-xs text-gray-400">{m.payment_mode} · {m.count} txns</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        {['','Cash','Cheque','NEFT','RTGS','IMPS','UPI','Card'].map(m => (
          <button key={m} onClick={() => { setMode(m); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${mode===m?'bg-navy-900 text-white':'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
            {m ? `${MODE_ICON[m]} ${m}` : 'All Modes'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-navy-900">
              {['Receipt #','Client','Date','Mode','Reference','Amount','TDS','Net','Bounced',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center text-gray-400 text-sm">Loading...</td></tr>
              ) : payments.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center">
                  <div className="text-4xl mb-2">💳</div>
                  <div className="text-sm text-gray-400">No payments recorded yet</div>
                </td></tr>
              ) : payments.map((p, i) => (
                <tr key={p.id} className={`border-t border-gray-50 hover:bg-gold-50/30 ${i%2===0?'bg-white':'bg-gray-50/40'} ${p.is_bounced?'bg-red-50/60':''}`}>
                  <td className="px-4 py-3 font-mono text-xs font-bold text-navy-900">{p.payment_number}</td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-navy-900">{p.client?.company_name}</div>
                    <div className="text-xs text-gray-400 font-mono">{p.client?.mobile}</div>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">{fmtDate(p.payment_date)}</td>
                  <td className="px-4 py-3">
                    <span className="badge-info">{MODE_ICON[p.payment_mode]} {p.payment_mode}</span>
                  </td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-500">{p.payment_reference || p.cheque_number || '—'}</td>
                  <td className="px-4 py-3 font-mono font-bold text-navy-900">{fmtAmt(p.amount)}</td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-500">{parseFloat(p.tds_amount||0)>0 ? fmtAmt(p.tds_amount) : '—'}</td>
                  <td className="px-4 py-3 font-mono text-sm font-bold text-green-700">{fmtAmt(parseFloat(p.amount||0)-parseFloat(p.tds_amount||0)-parseFloat(p.bank_charges||0))}</td>
                  <td className="px-4 py-3">
                    {p.is_bounced
                      ? <span className="badge-danger">⚠️ Bounced</span>
                      : <span className="badge-success">✓ Cleared</span>}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <button onClick={() => toast.success('Print receipt')} className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-navy-900 hover:text-white transition-all text-xs flex items-center justify-center">🖨️</button>
                      {!p.is_bounced && p.payment_mode === 'Cheque' && (
                        <button onClick={() => toast.error('Mark as bounced')} className="w-7 h-7 rounded-lg bg-gray-100 hover:bg-red-500 hover:text-white transition-all text-xs flex items-center justify-center">💥</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">Page {page} of {pages}</span>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page===1} className="w-8 h-8 rounded-lg text-xs border border-gray-200 disabled:opacity-30">‹</button>
              <button onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page===pages} className="w-8 h-8 rounded-lg text-xs border border-gray-200 disabled:opacity-30">›</button>
            </div>
          </div>
        )}
      </div>

      {/* Record Payment Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={e => e.target===e.currentTarget && setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-[520px] overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 flex items-center justify-between">
              <div className="font-display text-lg text-white">Record Payment</div>
              <button onClick={() => setShowForm(false)} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="form-label">Client *</label>
                  <select className="form-input" value={form.client_id} onChange={e => setForm(f=>({...f,client_id:e.target.value}))}>
                    <option value="">— Select Client —</option>
                    {(clientsData||[]).map(c => <option key={c.id} value={c.id}>{c.company_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Payment Date *</label>
                  <input type="date" className="form-input" value={form.payment_date} onChange={e => setForm(f=>({...f,payment_date:e.target.value}))} />
                </div>
                <div>
                  <label className="form-label">Payment Mode *</label>
                  <select className="form-input" value={form.payment_mode} onChange={e => setForm(f=>({...f,payment_mode:e.target.value}))}>
                    {['Cash','Cheque','NEFT','RTGS','IMPS','UPI','Card','Other'].map(m => <option key={m}>{m}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Amount *</label>
                  <input type="number" className="form-input font-mono" placeholder="0.00" value={form.amount} onChange={e => setForm(f=>({...f,amount:e.target.value}))} />
                </div>
                <div>
                  <label className="form-label">Reference / UTR / Cheque No.</label>
                  <input type="text" className="form-input font-mono" value={form.payment_reference} onChange={e => setForm(f=>({...f,payment_reference:e.target.value}))} />
                </div>
                <div className="col-span-2">
                  <label className="form-label">Notes</label>
                  <input type="text" className="form-input" placeholder="Against invoice INV-2024-0892..." value={form.notes} onChange={e => setForm(f=>({...f,notes:e.target.value}))} />
                </div>
              </div>
              {form.amount && <div className="bg-navy-900 rounded-xl p-4 text-center"><div className="text-white/50 text-xs mb-1">Amount Being Recorded</div><div className="text-gold-500 font-display text-2xl">{fmtAmt(form.amount)}</div></div>}
              <div className="flex gap-3 pt-2">
                <button onClick={handleRecord} className="btn-gold flex-1 justify-center py-2.5">✅ Record Payment</button>
                <button onClick={() => setShowForm(false)} className="btn-outline px-6">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
