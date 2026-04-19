import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { invoicesApi } from '../../services/invoices';
import toast from 'react-hot-toast';

const STATUS_COLORS = {
  Draft:     'badge-info',    Sent:      'badge-info',
  Finalized: 'badge-success', Paid:      'badge-success',
  Partial:   'badge-warning', Overdue:   'badge-danger',
  Cancelled: 'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full',
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-IN', { day:'2-digit', month:'short', year:'numeric' }) : '—';
const fmtAmt  = (n) => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;

export default function InvoiceList() {
  const [search, setSearch]   = useState('');
  const [status, setStatus]   = useState('');
  const [page, setPage]       = useState(1);
  const PER_PAGE = 10;

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['invoices', search, status, page],
    queryFn:  () => invoicesApi.getAll({ search, status, page, per_page: PER_PAGE }).then(r => r.data),
    keepPreviousData: true,
  });

  const invoices = data?.data || [];
  const total    = data?.meta?.pagination?.total || 0;
  const pages    = data?.meta?.pagination?.total_pages || 1;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Invoices</h1>
          <p className="text-sm text-gray-400 mt-0.5">{total} invoices total</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
          <Link to="/invoices/new" className="btn-gold text-sm px-4 py-2 no-underline">+ New Invoice</Link>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-48">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Search invoice number, client, GSTIN..."
                 value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                 className="form-input pl-8" />
        </div>
        {['', 'Draft', 'Sent', 'Finalized', 'Paid', 'Overdue', 'Cancelled'].map(s => (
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
            <thead>
              <tr className="bg-navy-900">
                {['Invoice #', 'Client', 'Date', 'Due Date', 'Amount', 'Paid', 'Balance', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60 whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400 text-sm">Loading invoices...</td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400 text-sm">No invoices found</td></tr>
              ) : invoices.map(inv => (
                <tr key={inv.id} className="border-t border-gray-50 hover:bg-gold-50/30 cursor-pointer transition-colors"
                    onClick={() => window.location.href = `/invoices/${inv.id}`}>
                  <td className="px-4 py-3">
                    <span className="font-mono text-xs font-semibold text-navy-900">{inv.invoice_number}</span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-sm font-medium text-navy-900">{inv.client?.company_name || inv.client_name}</div>
                    <div className="text-xs text-gray-400 font-mono">{inv.client_gstin}</div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600 font-mono whitespace-nowrap">{fmtDate(inv.invoice_date)}</td>
                  <td className="px-4 py-3 text-sm font-mono whitespace-nowrap"
                      style={{ color: new Date(inv.due_date) < new Date() && inv.invoice_status !== 'Paid' ? '#C0392B' : '#5A5A4A' }}>
                    {fmtDate(inv.due_date)}
                  </td>
                  <td className="px-4 py-3 text-sm font-mono font-semibold text-navy-900 whitespace-nowrap">{fmtAmt(inv.grand_total)}</td>
                  <td className="px-4 py-3 text-sm font-mono text-green-700 whitespace-nowrap">{fmtAmt(inv.amount_paid)}</td>
                  <td className="px-4 py-3 text-sm font-mono whitespace-nowrap"
                      style={{ color: parseFloat(inv.balance_due) > 0 ? '#C0392B' : '#1A7A4A' }}>
                    {fmtAmt(inv.balance_due)}
                  </td>
                  <td className="px-4 py-3">
                    <span className={STATUS_COLORS[inv.invoice_status] || 'badge-info'}>{inv.invoice_status}</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <button className="text-gray-300 hover:text-navy-900 transition-colors text-sm px-2"
                            onClick={e => { e.stopPropagation(); toast.success(`Actions for ${inv.invoice_number}`); }}>⋯</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">Page {page} of {pages} · {total} invoices</span>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                      className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30 transition-all">‹</button>
              {Array.from({ length: Math.min(5, pages) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs transition-all ${page === p ? 'bg-navy-900 text-white' : 'border border-gray-200 hover:border-navy-900'}`}>
                  {p}
                </button>
              ))}
              <button onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}
                      className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30 transition-all">›</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
