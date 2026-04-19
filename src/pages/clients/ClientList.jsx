import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { clientsApi } from '../../services/clients';
import toast from 'react-hot-toast';

const STATUS_COLOR = { Active: 'badge-success', Inactive: 'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full', Blacklisted: 'badge-danger' };
const CREDIT_COLOR = { normal: 'text-green-700', warning: 'text-orange-600', danger: 'text-orange-700', overlimit: 'text-red-700', blocked: 'text-red-800' };

export default function ClientList() {
  const [search, setSearch]   = useState('');
  const [type,   setType]     = useState('');
  const [status, setStatus]   = useState('');
  const [page,   setPage]     = useState(1);
  const [drawer, setDrawer]   = useState(null);
  const [drawerTab, setDrawerTab] = useState('details');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['clients', search, type, status, page],
    queryFn:  () => clientsApi.getAll({ search, client_type: type, client_status: status, page, per_page: 10 }).then(r => r.data),
    keepPreviousData: true,
  });

  const { data: ledgerData } = useQuery({
    queryKey: ['client-ledger', drawer?.id],
    queryFn:  () => drawer ? clientsApi.getLedger(drawer.id).then(r => r.data.data) : null,
    enabled:  !!drawer && drawerTab === 'ledger',
  });

  const clients = data?.data || [];
  const total   = data?.meta?.pagination?.total || 0;
  const pages   = data?.meta?.pagination?.total_pages || 1;

  const fmtNum = n => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;
  const creditPct = c => c.credit_limit > 0 ? Math.min(102, ((c.credit_used / c.credit_limit) * 100)) : 0;
  const creditLabel = c => {
    const pct = creditPct(c);
    if (c.is_blocked)  return { label: 'Blocked',    cls: 'blocked' };
    if (pct >= 100)    return { label: 'Overlimit',  cls: 'overlimit' };
    if (pct >= 90)     return { label: 'Danger',     cls: 'danger' };
    if (pct >= 75)     return { label: 'Warning',    cls: 'warning' };
    return             { label: 'Normal',    cls: 'normal' };
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Clients</h1>
          <p className="text-sm text-gray-400 mt-0.5">{total} clients total</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Importing clients...')}>📥 Import</button>
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
          <button className="btn-gold text-sm px-4 py-2" onClick={() => toast.success('Add client form opening...')}>+ New Client</button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label: 'Total Clients', val: total, color: '#0F1F3D' },
          { label: 'Active',        val: clients.filter(c => c.client_status === 'Active').length, color: '#1A7A4A' },
          { label: 'With Overdue',  val: clients.filter(c => c.overdue_amount > 0).length, color: '#E07B39' },
          { label: 'Overlimit',     val: clients.filter(c => creditPct(c) >= 100).length, color: '#C0392B' },
          { label: 'Blacklisted',   val: clients.filter(c => c.client_status === 'Blacklisted').length, color: '#C0392B' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-4 cursor-pointer hover:-translate-y-0.5 transition-all" style={{ borderTopWidth: 2, borderTopStyle: 'solid', borderTopColor: color }}>
            <div className="font-display text-2xl text-navy-900 mb-0.5">{val}</div>
            <div className="text-xs text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-48">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Search name, code, GSTIN, city, phone..."
                 value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                 className="form-input pl-8" />
        </div>
        <select value={type} onChange={e => { setType(e.target.value); setPage(1); }} className="form-input w-auto">
          <option value="">All Types</option>
          {['Retail','Wholesale','Distributor','Corporate','Government','Export'].map(t => <option key={t}>{t}</option>)}
        </select>
        <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }} className="form-input w-auto">
          <option value="">All Status</option>
          {['Active','Inactive','Blacklisted'].map(s => <option key={s}>{s}</option>)}
        </select>
        <button onClick={() => { setSearch(''); setType(''); setStatus(''); setPage(1); }}
                className="btn-outline text-xs px-3 py-2">✕ Clear</button>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-navy-900">
                {['Client', 'Type', 'Location', 'Outstanding', 'Credit Status', 'Total Sales', 'Last Invoice', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400 text-sm">Loading clients...</td></tr>
              ) : clients.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400 text-sm">No clients found</td></tr>
              ) : clients.map(c => {
                const cl = creditLabel(c);
                const pct = creditPct(c);
                return (
                  <tr key={c.id} onClick={() => { setDrawer(c); setDrawerTab('details'); }}
                      className="border-t border-gray-50 hover:bg-gold-50/30 cursor-pointer transition-colors">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0"
                             style={{ background: '#0F1F3D20', color: '#0F1F3D' }}>
                          {c.company_name[0]}
                        </div>
                        <div>
                          <div className="text-sm font-semibold text-navy-900">{c.company_name}</div>
                          <div className="text-xs text-gray-400 font-mono">{c.client_code} · {c.gstin}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="badge-info text-xs">{c.client_type}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm text-gray-600">{c.billing_city}</div>
                      <div className="text-xs text-gray-400">{c.billing_state}</div>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`text-sm font-mono font-bold ${parseFloat(c.outstanding_amount) > 0 ? 'text-red-700' : 'text-green-700'}`}>
                        {parseFloat(c.outstanding_amount) > 0 ? fmtNum(c.outstanding_amount) : '✓ NIL'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full flex-shrink-0"
                             style={{ background: cl.cls === 'normal' ? '#1A7A4A' : cl.cls === 'warning' ? '#E07B39' : '#C0392B',
                               animation: cl.cls === 'overlimit' || cl.cls === 'blocked' ? 'pulse 1.5s infinite' : 'none' }} />
                        <span className={`text-xs font-semibold ${CREDIT_COLOR[cl.cls]}`}>{cl.label} ({pct.toFixed(0)}%)</span>
                      </div>
                      {c.credit_limit > 0 && (
                        <div className="mt-1 h-1 w-20 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`,
                            background: pct >= 90 ? '#C0392B' : pct >= 75 ? '#E07B39' : '#1A7A4A' }} />
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3 text-sm font-mono text-gray-600">{fmtNum(c.total_invoiced)}</td>
                    <td className="px-4 py-3 text-xs text-gray-400 font-mono">
                      {c.last_invoice_date ? new Date(c.last_invoice_date).toLocaleDateString('en-IN') : '—'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={STATUS_COLOR[c.client_status]}>{c.client_status}</span>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button onClick={e => { e.stopPropagation(); toast.success(`Actions for ${c.company_name}`); }}
                              className="text-gray-300 hover:text-navy-900 transition-colors">⋯</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">Page {page} of {pages}</span>
            <div className="flex gap-1">
              <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1}
                      className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30">‹</button>
              {Array.from({ length: Math.min(5, pages) }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => setPage(p)}
                        className={`w-8 h-8 rounded-lg text-xs ${page === p ? 'bg-navy-900 text-white' : 'border border-gray-200 hover:border-navy-900'}`}>{p}</button>
              ))}
              <button onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages}
                      className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30">›</button>
            </div>
          </div>
        )}
      </div>

      {/* Client Detail Drawer */}
      {drawer && (
        <div className="fixed inset-0 bg-black/35 backdrop-blur-sm z-50 flex justify-end" onClick={e => e.target === e.currentTarget && setDrawer(null)}>
          <div className="w-[520px] h-full bg-white flex flex-col overflow-hidden animate-[slideInRight_0.3s_ease]"
               style={{ animation: 'slideIn 0.3s ease' }}>
            {/* Drawer header */}
            <div className="bg-navy-900 px-6 py-5">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-display text-lg text-white mb-1">{drawer.company_name}</div>
                  <div className="text-xs text-gold-500 font-mono">{drawer.client_code} · {drawer.client_type} · {drawer.billing_city}</div>
                  <div className="flex gap-2 mt-2">
                    <span className={STATUS_COLOR[drawer.client_status]}>{drawer.client_status}</span>
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${creditLabel(drawer).cls === 'normal' ? 'bg-green-900/30 text-green-300' : 'bg-red-900/30 text-red-300'}`}>
                      {creditLabel(drawer).label} Credit
                    </span>
                  </div>
                </div>
                <button onClick={() => setDrawer(null)} className="text-white/50 hover:text-white text-lg w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex bg-gray-50 border-b border-gray-100">
              {['details','ledger','invoices','contacts','credit'].map(tab => (
                <button key={tab} onClick={() => setDrawerTab(tab)}
                        className={`flex-1 py-3 text-xs font-semibold capitalize transition-all border-b-2 ${drawerTab === tab ? 'text-navy-900 border-gold-500 bg-white' : 'text-gray-400 border-transparent hover:text-gray-600'}`}>
                  {tab}
                </button>
              ))}
            </div>

            {/* Tab content */}
            <div className="flex-1 overflow-y-auto p-5">
              {drawerTab === 'details' && (
                <div className="space-y-5">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Company Info</div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ['GSTIN', drawer.gstin, true],
                        ['PAN', drawer.pan, true],
                        ['Type', drawer.client_type, false],
                        ['Payment Terms', `Net ${drawer.payment_terms} days`, false],
                        ['Phone', drawer.phone, true],
                        ['Email', drawer.email, false],
                      ].map(([label, val, mono]) => (
                        <div key={label}>
                          <div className="text-xs text-gray-400 mb-0.5">{label}</div>
                          <div className={`text-sm font-semibold text-navy-900 ${mono ? 'font-mono' : ''}`}>{val || '—'}</div>
                        </div>
                      ))}
                      <div className="col-span-2">
                        <div className="text-xs text-gray-400 mb-0.5">Billing Address</div>
                        <div className="text-sm text-navy-900">{drawer.billing_address}</div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Financial Summary</div>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        ['Total Invoiced', fmtNum(drawer.total_invoiced), 'text-navy-900'],
                        ['Total Received', fmtNum(drawer.total_received), 'text-green-700'],
                        ['Outstanding', fmtNum(drawer.outstanding_amount), parseFloat(drawer.outstanding_amount) > 0 ? 'text-orange-600' : 'text-green-700'],
                        ['Credit Limit', fmtNum(drawer.credit_limit), 'text-navy-900'],
                        ['Credit Score', `${drawer.credit_score}/100`, parseInt(drawer.credit_score) >= 70 ? 'text-green-700' : 'text-orange-600'],
                        ['Avg Pay Days', `${drawer.avg_payment_days || '—'} days`, 'text-navy-900'],
                      ].map(([label, val, cls]) => (
                        <div key={label}>
                          <div className="text-xs text-gray-400 mb-0.5">{label}</div>
                          <div className={`text-sm font-bold font-mono ${cls}`}>{val}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {drawerTab === 'ledger' && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Account Statement</div>
                  {ledgerData?.ledger?.map((entry, i) => (
                    <div key={i} className="flex items-center gap-3 py-2.5 border-b border-gray-50">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 ${entry.debit > 0 ? 'bg-red-500' : 'bg-green-500'}`} />
                      <div className="flex-1">
                        <div className="text-xs font-semibold text-navy-900">{entry.type} · {entry.reference}</div>
                        <div className="text-xs text-gray-400">{entry.date}</div>
                      </div>
                      <div className="text-right">
                        <div className={`text-xs font-mono font-bold ${entry.debit > 0 ? 'text-red-700' : 'text-green-700'}`}>
                          {entry.debit > 0 ? `+ ₹${entry.debit.toLocaleString('en-IN')}` : `- ₹${entry.credit.toLocaleString('en-IN')}`}
                        </div>
                        <div className="text-xs text-gray-400">Bal: ₹{entry.balance.toLocaleString('en-IN')} {entry.balance_type}</div>
                      </div>
                    </div>
                  ))}
                  {ledgerData?.summary && (
                    <div className="mt-3 p-3 rounded-xl bg-navy-900 flex justify-between items-center">
                      <span className="text-white/60 text-xs font-semibold">Closing Balance</span>
                      <span className="text-gold-500 font-mono font-bold">{fmtNum(ledgerData.summary.outstanding)} Dr</span>
                    </div>
                  )}
                </div>
              )}

              {drawerTab === 'credit' && (
                <div className="space-y-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Credit Management</div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      ['Credit Limit', fmtNum(drawer.credit_limit)],
                      ['Credit Used', fmtNum(drawer.credit_used)],
                      ['Available', fmtNum(Math.max(0, drawer.credit_limit - drawer.credit_used))],
                      ['Usage %', `${creditPct(drawer).toFixed(0)}%`],
                    ].map(([label, val]) => (
                      <div key={label} className="bg-gray-50 rounded-xl p-3">
                        <div className="text-xs text-gray-400 mb-1">{label}</div>
                        <div className="text-sm font-bold font-mono text-navy-900">{val}</div>
                      </div>
                    ))}
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full rounded-full transition-all" style={{
                      width: `${Math.min(100, creditPct(drawer))}%`,
                      background: creditPct(drawer) >= 90 ? '#C0392B' : creditPct(drawer) >= 75 ? '#E07B39' : '#1A7A4A'
                    }} />
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button onClick={() => toast.success('Credit increase form opened')}
                            className="flex-1 btn-outline text-xs py-2 justify-center">📈 Increase Limit</button>
                    <button onClick={() => toast.error('Blocking account...')}
                            className="flex-1 btn-outline text-xs py-2 justify-center text-red-600 border-red-200">🚫 Block Account</button>
                  </div>
                </div>
              )}

              {drawerTab === 'contacts' && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Contact Persons</div>
                  <div className="text-sm text-gray-400 text-center py-8">No contacts added yet.</div>
                </div>
              )}

              {drawerTab === 'invoices' && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Recent Invoices</div>
                  <div className="text-sm text-gray-400 text-center py-8">Invoice history loads from API.</div>
                </div>
              )}
            </div>

            {/* Action bar */}
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button onClick={() => toast.success(`New invoice for ${drawer.company_name}`)} className="btn-primary flex-1 justify-center text-sm py-2.5">+ New Invoice</button>
              <button onClick={() => toast.success('Edit client')} className="btn-outline px-4 py-2.5 text-sm">✏️</button>
              <button onClick={() => toast.success('Call client')} className="btn-outline px-4 py-2.5 text-sm">📞</button>
              <button onClick={() => toast.success('WhatsApp')} className="btn-outline px-4 py-2.5 text-sm">💬</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
