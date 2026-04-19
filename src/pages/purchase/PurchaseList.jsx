import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_COLOR = {
  Draft: 'badge-info', Sent: 'badge-info', Acknowledged: 'badge-warning',
  Partial: 'badge-warning', Received: 'badge-success', Cancelled: 'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full',
};
const fmtAmt  = n => `₹ ${Number(n||0).toLocaleString('en-IN')}`;
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : '—';

export default function PurchaseList() {
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const [page,   setPage]   = useState(1);
  const [drawer, setDrawer] = useState(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['purchase-orders', status, search, page],
    queryFn:  () => api.get('/purchase', { params: { status, search, page, per_page: 10 } }).then(r => r.data),
    keepPreviousData: true,
  });
  const { data: statsData } = useQuery({
    queryKey: ['po-stats'],
    queryFn:  () => api.get('/purchase/stats').then(r => r.data.data),
  });
  const { data: drawerData } = useQuery({
    queryKey: ['po-detail', drawer?.id],
    queryFn:  () => drawer ? api.get(`/purchase/${drawer.id}`).then(r => r.data.data.po) : null,
    enabled: !!drawer,
  });

  const pos   = data?.data || [];
  const total = data?.meta?.pagination?.total || 0;
  const pages = data?.meta?.pagination?.total_pages || 1;

  const handleSend = async (id) => {
    try { await api.post(`/purchase/${id}/send`); toast.success('PO sent to vendor!'); refetch(); }
    catch { toast.error('Failed to send PO'); }
  };

  const handleCancel = async (id) => {
    try { await api.post(`/purchase/${id}/cancel`); toast.success('PO cancelled'); refetch(); }
    catch (e) { toast.error(e.response?.data?.error?.message || 'Failed'); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Purchase Orders</h1>
          <p className="text-sm text-gray-400 mt-0.5">{total} purchase orders</p>
        </div>
        <div className="flex gap-3">
          <Link to="/purchase/new" className="btn-gold text-sm px-4 py-2 no-underline">+ New PO</Link>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-4 gap-3">
        {[
          { label: 'This Month', val: fmtAmt(statsData?.this_month), color: '#0F1F3D' },
          { label: 'Pending',    val: statsData?.pending || 0,       color: '#C8A84B' },
          { label: 'Overdue',    val: statsData?.overdue || 0,       color: '#C0392B' },
          { label: 'Total POs',  val: total,                         color: '#1A4A7A' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-4" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor: color }}>
            <div className="font-display text-2xl text-navy-900">{val}</div>
            <div className="text-xs text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-48">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Search PO number..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} className="form-input pl-8" />
        </div>
        {['', 'Draft', 'Sent', 'Partial', 'Received', 'Cancelled'].map(s => (
          <button key={s} onClick={() => { setStatus(s); setPage(1); }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${status === s ? 'bg-navy-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
            {s || 'All'}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead><tr className="bg-navy-900">
              {['PO Number','Vendor','PO Date','Expected','Items','Total','Paid','Balance','Status',''].map(h => (
                <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center text-gray-400 text-sm">Loading...</td></tr>
              ) : pos.length === 0 ? (
                <tr><td colSpan={10} className="px-4 py-12 text-center">
                  <div className="text-4xl mb-2">📦</div>
                  <div className="text-sm text-gray-400">No purchase orders found</div>
                </td></tr>
              ) : pos.map((po, i) => (
                <tr key={po.id} onClick={() => setDrawer(po)}
                    className="border-t border-gray-50 hover:bg-gold-50/30 cursor-pointer">
                  <td className="px-4 py-3 font-mono text-xs font-bold text-navy-900">{po.po_number}</td>
                  <td className="px-4 py-3 text-sm font-medium text-navy-900">{po.vendor_id}</td>
                  <td className="px-4 py-3 text-xs font-mono text-gray-600">{fmtDate(po.po_date)}</td>
                  <td className="px-4 py-3 text-xs font-mono" style={{ color: po.expected_date && new Date(po.expected_date) < new Date() && po.po_status !== 'Received' ? '#C0392B' : '#5A5A4A' }}>{fmtDate(po.expected_date)}</td>
                  <td className="px-4 py-3 text-center font-mono text-sm text-gray-600">—</td>
                  <td className="px-4 py-3 font-mono text-sm font-bold text-navy-900">{fmtAmt(po.grand_total)}</td>
                  <td className="px-4 py-3 font-mono text-sm text-green-700">{fmtAmt(po.amount_paid)}</td>
                  <td className="px-4 py-3 font-mono text-sm" style={{ color: parseFloat(po.balance_due||0)>0?'#C0392B':'#1A7A4A' }}>{fmtAmt(po.balance_due)}</td>
                  <td className="px-4 py-3"><span className={STATUS_COLOR[po.po_status]}>{po.po_status}</span></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1" onClick={e => e.stopPropagation()}>
                      {po.po_status === 'Draft' && (
                        <button onClick={() => handleSend(po.id)} className="text-xs px-2 py-1 rounded bg-blue-50 text-blue-700 hover:bg-blue-100">📧 Send</button>
                      )}
                      {['Sent','Acknowledged','Partial'].includes(po.po_status) && (
                        <button onClick={() => { setDrawer(po); toast.info('Open PO to receive goods'); }} className="text-xs px-2 py-1 rounded bg-green-50 text-green-700 hover:bg-green-100">✅ Receive</button>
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

      {/* PO Detail Drawer */}
      {drawer && (
        <div className="fixed inset-0 bg-black/35 backdrop-blur-sm z-50 flex justify-end" onClick={e => e.target===e.currentTarget && setDrawer(null)}>
          <div className="w-[520px] h-full bg-white flex flex-col overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 flex items-start justify-between">
              <div>
                <div className="text-xs text-gold-500 font-mono mb-1">Purchase Order</div>
                <div className="font-display text-xl text-white">{drawer.po_number}</div>
                <div className="mt-2 flex gap-2">
                  <span className={STATUS_COLOR[drawer.po_status]}>{drawer.po_status}</span>
                  <span className="text-xs text-white/40">PO Date: {fmtDate(drawer.po_date)}</span>
                </div>
              </div>
              <button onClick={() => setDrawer(null)} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Expected Date', fmtDate(drawer.expected_date)],
                  ['Received Date', fmtDate(drawer.received_date)],
                  ['Grand Total',   fmtAmt(drawer.grand_total)],
                  ['Amount Paid',   fmtAmt(drawer.amount_paid)],
                  ['Balance Due',   fmtAmt(drawer.balance_due)],
                  ['Payment Terms', `Net ${drawer.payment_terms} days`],
                ].map(([l, v]) => (
                  <div key={l} className="bg-gray-50 rounded-xl p-3">
                    <div className="text-xs text-gray-400 mb-0.5">{l}</div>
                    <div className="text-sm font-bold text-navy-900 font-mono">{v}</div>
                  </div>
                ))}
              </div>

              {/* Items */}
              {drawerData?.items && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Line Items</div>
                  <div className="border border-gray-100 rounded-xl overflow-hidden">
                    {drawerData.items.map((item, i) => (
                      <div key={i} className={`flex items-center gap-3 p-3 ${i > 0 ? 'border-t border-gray-50' : ''}`}>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-navy-900 truncate">{item.product_name}</div>
                          <div className="text-xs text-gray-400 font-mono">{item.product_code} · HSN {item.hsn_code}</div>
                        </div>
                        <div className="text-right text-xs">
                          <div className="font-mono font-bold text-navy-900">{Number(item.qty_ordered).toLocaleString('en-IN')} {item.unit}</div>
                          <div className="text-gray-400">@ ₹{Number(item.rate).toLocaleString('en-IN')}</div>
                          <div className={`font-semibold ${item.is_received ? 'text-green-700' : 'text-orange-600'}`}>
                            {item.is_received ? '✅ Received' : `Pending: ${Number(item.qty_pending).toLocaleString('en-IN')}`}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {drawer.notes && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-2">Notes</div>
                  <div className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3">{drawer.notes}</div>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              {['Sent','Acknowledged','Partial'].includes(drawer.po_status) && (
                <button onClick={() => toast.success('Open GRN form')} className="btn-gold flex-1 justify-center text-sm py-2.5">✅ Receive Goods (GRN)</button>
              )}
              {drawer.po_status === 'Draft' && (
                <button onClick={() => handleSend(drawer.id)} className="btn-primary flex-1 justify-center text-sm py-2.5">📧 Send to Vendor</button>
              )}
              <button onClick={() => toast.success('Print PO')} className="btn-outline px-4 py-2.5 text-sm">🖨️</button>
              {drawer.po_status !== 'Received' && drawer.po_status !== 'Cancelled' && (
                <button onClick={() => handleCancel(drawer.id)} className="btn-outline px-4 py-2.5 text-sm text-red-600 border-red-200">✕</button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
