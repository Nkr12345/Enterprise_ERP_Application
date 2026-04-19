import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const STATUS_COLOR = {
  Active:      'badge-success',
  Inactive:    'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full',
  Blacklisted: 'badge-danger',
};
const fmtAmt  = n => `₹ ${Number(n||0).toLocaleString('en-IN')}`;
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : '—';

export default function VendorList() {
  const [search, setSearch] = useState('');
  const [type,   setType]   = useState('');
  const [page,   setPage]   = useState(1);
  const [drawer, setDrawer] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    company_name: '', gstin: '', vendor_type: 'Trader', state_code: '',
    payment_terms: 30, address: '', city: '', state: '', pincode: '',
    phone: '', mobile: '', email: '', bank_name: '', account_number: '', ifsc_code: '',
  });

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['vendors', search, type, page],
    queryFn:  () => api.get('/vendors', { params: { search, vendor_type: type, page, per_page: 10 } }).then(r => r.data),
    keepPreviousData: true,
  });

  const vendors = data?.data || [];
  const total   = data?.meta?.pagination?.total || 0;
  const pages   = data?.meta?.pagination?.total_pages || 1;

  const handleCreate = async () => {
    if (!form.company_name) { toast.error('Company name required'); return; }
    try {
      await api.post('/vendors', form);
      toast.success(`Vendor ${form.company_name} created!`);
      refetch();
      setShowForm(false);
      setForm({ company_name:'', gstin:'', vendor_type:'Trader', state_code:'', payment_terms:30, address:'', city:'', state:'', pincode:'', phone:'', mobile:'', email:'', bank_name:'', account_number:'', ifsc_code:'' });
    } catch (e) { toast.error(e.response?.data?.error?.message || 'Failed'); }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Vendors</h1>
          <p className="text-sm text-gray-400 mt-0.5">{total} suppliers registered</p>
        </div>
        <div className="flex gap-3">
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
          <button className="btn-gold text-sm px-4 py-2" onClick={() => setShowForm(true)}>+ New Vendor</button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="card p-4 flex gap-3 flex-wrap items-center">
        <div className="relative flex-1 min-w-48">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
          <input type="text" placeholder="Search name, code, GSTIN..."
                 value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                 className="form-input pl-8" />
        </div>
        <select value={type} onChange={e => { setType(e.target.value); setPage(1); }} className="form-input w-auto">
          <option value="">All Types</option>
          {['Manufacturer','Trader','Service','Importer'].map(t => <option key={t}>{t}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-navy-900">
                {['Vendor','Type','GSTIN','Location','Outstanding','Total Purchased','Rating','Status',''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center text-gray-400 text-sm">Loading vendors...</td></tr>
              ) : vendors.length === 0 ? (
                <tr><td colSpan={9} className="px-4 py-12 text-center">
                  <div className="text-4xl mb-2">🏭</div>
                  <div className="text-sm text-gray-400">No vendors found. Add your first supplier!</div>
                </td></tr>
              ) : vendors.map((v, i) => (
                <tr key={v.id} onClick={() => setDrawer(v)}
                    className="border-t border-gray-50 hover:bg-gold-50/30 cursor-pointer transition-colors">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-navy-900/10 flex items-center justify-center text-sm font-bold text-navy-900 flex-shrink-0">
                        {v.company_name?.[0]}
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-navy-900">{v.company_name}</div>
                        <div className="text-xs text-gray-400 font-mono">{v.vendor_code}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className="badge-info">{v.vendor_type}</span></td>
                  <td className="px-4 py-3 font-mono text-xs text-gray-600">{v.gstin || '—'}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">{v.city}{v.state ? `, ${v.state}` : ''}</td>
                  <td className="px-4 py-3 font-mono text-sm font-bold" style={{ color: parseFloat(v.outstanding||0) > 0 ? '#E07B39' : '#1A7A4A' }}>
                    {parseFloat(v.outstanding||0) > 0 ? fmtAmt(v.outstanding) : '✓ NIL'}
                  </td>
                  <td className="px-4 py-3 font-mono text-sm text-gray-600">{fmtAmt(v.total_purchased)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      {'★★★★★'.split('').map((s, si) => (
                        <span key={si} style={{ color: si < Math.round(v.rating||3) ? '#C8A84B' : '#E8E4DC', fontSize: '12px' }}>★</span>
                      ))}
                      <span className="text-xs text-gray-400 ml-1">{Number(v.rating||3).toFixed(1)}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3"><span className={STATUS_COLOR[v.vendor_status]}>{v.vendor_status}</span></td>
                  <td className="px-4 py-3">
                    <button onClick={e => { e.stopPropagation(); toast.success(`Create PO for ${v.company_name}`); }}
                            className="text-xs px-3 py-1 rounded-lg bg-navy-900 text-white hover:bg-navy-800 transition-all">+ PO</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
            <span className="text-xs text-gray-400">Page {page} of {pages} · {total} vendors</span>
            <div className="flex gap-1">
              {[...Array(Math.min(pages,5))].map((_, i) => (
                <button key={i} onClick={() => setPage(i+1)}
                        className={`w-8 h-8 rounded-lg text-xs ${page===i+1?'bg-navy-900 text-white':'border border-gray-200 hover:border-navy-900'}`}>{i+1}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Vendor Drawer */}
      {drawer && (
        <div className="fixed inset-0 bg-black/35 backdrop-blur-sm z-50 flex justify-end" onClick={e => e.target===e.currentTarget && setDrawer(null)}>
          <div className="w-[460px] h-full bg-white flex flex-col overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 flex items-start justify-between">
              <div>
                <div className="font-display text-lg text-white">{drawer.company_name}</div>
                <div className="text-xs text-gold-500 font-mono mt-1">{drawer.vendor_code} · {drawer.vendor_type}</div>
                <div className="mt-2"><span className={STATUS_COLOR[drawer.vendor_status]}>{drawer.vendor_status}</span></div>
              </div>
              <button onClick={() => setDrawer(null)} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div className="grid grid-cols-2 gap-3">
                {[
                  ['GSTIN', drawer.gstin, true],
                  ['PAN', drawer.pan, true],
                  ['State Code', drawer.state_code, false],
                  ['Payment Terms', `Net ${drawer.payment_terms} days`, false],
                  ['Lead Time', `${drawer.lead_time_days||7} days`, false],
                  ['Rating', `${drawer.rating||3}/5 ★`, false],
                ].map(([l, v, mono]) => (
                  <div key={l} className="bg-gray-50 rounded-xl p-3">
                    <div className="text-xs text-gray-400 mb-0.5">{l}</div>
                    <div className={`text-sm font-bold text-navy-900 ${mono?'font-mono':''}`}>{v||'—'}</div>
                  </div>
                ))}
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Contact</div>
                <div className="space-y-2 text-sm">
                  {drawer.address && <div className="text-gray-600">{drawer.address}, {drawer.city}</div>}
                  {drawer.phone   && <div className="text-gray-600">📞 {drawer.phone}</div>}
                  {drawer.email   && <div className="text-gray-600">📧 {drawer.email}</div>}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Financials</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Total Purchased', fmtAmt(drawer.total_purchased), 'text-navy-900'],
                    ['Total Paid',      fmtAmt(drawer.total_paid),      'text-green-700'],
                    ['Outstanding',     fmtAmt(drawer.outstanding),     parseFloat(drawer.outstanding||0)>0?'text-orange-600':'text-green-700'],
                    ['Credit Limit',    fmtAmt(drawer.credit_limit),    'text-navy-900'],
                  ].map(([l,v,cls]) => (
                    <div key={l} className="bg-gray-50 rounded-xl p-3">
                      <div className="text-xs text-gray-400 mb-0.5">{l}</div>
                      <div className={`text-sm font-bold font-mono ${cls}`}>{v}</div>
                    </div>
                  ))}
                </div>
              </div>
              {(drawer.bank_name || drawer.account_number) && (
                <div>
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Bank Details</div>
                  <div className="bg-gray-50 rounded-xl p-4 space-y-1.5 text-sm">
                    {drawer.bank_name       && <div><span className="text-gray-400">Bank: </span><span className="font-semibold text-navy-900">{drawer.bank_name}</span></div>}
                    {drawer.account_number  && <div><span className="text-gray-400">A/C: </span><span className="font-mono text-navy-900">{drawer.account_number}</span></div>}
                    {drawer.ifsc_code       && <div><span className="text-gray-400">IFSC: </span><span className="font-mono text-navy-900">{drawer.ifsc_code}</span></div>}
                  </div>
                </div>
              )}
            </div>
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button onClick={() => toast.success(`Create PO for ${drawer.company_name}`)} className="btn-gold flex-1 justify-center text-sm py-2.5">📦 Create PO</button>
              <button onClick={() => toast.success('Edit vendor')} className="btn-outline px-4 py-2.5 text-sm">✏️</button>
              <button onClick={() => toast.success('Call vendor')} className="btn-outline px-4 py-2.5 text-sm">📞</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Vendor Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center" onClick={e => e.target===e.currentTarget && setShowForm(false)}>
          <div className="bg-white rounded-2xl shadow-2xl w-[580px] overflow-hidden max-h-[90vh] overflow-y-auto">
            <div className="bg-navy-900 px-6 py-5 flex items-center justify-between sticky top-0 z-10">
              <div className="font-display text-lg text-white">Add New Vendor</div>
              <button onClick={() => setShowForm(false)} className="text-white/50 hover:text-white w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="form-label">Company Name *</label>
                  <input className="form-input" value={form.company_name} onChange={e => setForm(f=>({...f,company_name:e.target.value}))} placeholder="Aiswarya Polyflex Pvt Ltd" />
                </div>
                {[['GSTIN','gstin'],['PAN','pan'],['State Code','state_code']].map(([l,k]) => (
                  <div key={k}>
                    <label className="form-label">{l}</label>
                    <input className="form-input font-mono" value={form[k]||''} onChange={e => setForm(f=>({...f,[k]:e.target.value}))} placeholder={l} />
                  </div>
                ))}
                <div>
                  <label className="form-label">Vendor Type</label>
                  <select className="form-input" value={form.vendor_type} onChange={e => setForm(f=>({...f,vendor_type:e.target.value}))}>
                    {['Manufacturer','Trader','Service','Importer'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="form-label">Payment Terms</label>
                  <select className="form-input" value={form.payment_terms} onChange={e => setForm(f=>({...f,payment_terms:parseInt(e.target.value)}))}>
                    {[0,15,30,45,60,90].map(d => <option key={d} value={d}>{d===0?'Immediate':`Net ${d}`}</option>)}
                  </select>
                </div>
                {[['Phone','phone'],['Email','email'],['Mobile','mobile']].map(([l,k]) => (
                  <div key={k}>
                    <label className="form-label">{l}</label>
                    <input className="form-input" value={form[k]||''} onChange={e => setForm(f=>({...f,[k]:e.target.value}))} />
                  </div>
                ))}
                <div className="col-span-2">
                  <label className="form-label">Address</label>
                  <input className="form-input" value={form.address} onChange={e => setForm(f=>({...f,address:e.target.value}))} />
                </div>
                {[['City','city'],['State','state'],['Pincode','pincode']].map(([l,k]) => (
                  <div key={k}>
                    <label className="form-label">{l}</label>
                    <input className="form-input" value={form[k]||''} onChange={e => setForm(f=>({...f,[k]:e.target.value}))} />
                  </div>
                ))}
                <div className="col-span-2 border-t border-gray-100 pt-4">
                  <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Bank Details</div>
                  <div className="grid grid-cols-2 gap-4">
                    {[['Bank Name','bank_name'],['Account No.','account_number'],['IFSC Code','ifsc_code']].map(([l,k]) => (
                      <div key={k}>
                        <label className="form-label">{l}</label>
                        <input className="form-input font-mono" value={form[k]||''} onChange={e => setForm(f=>({...f,[k]:e.target.value}))} />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="flex gap-3 pt-2">
                <button onClick={handleCreate} className="btn-gold flex-1 justify-center py-2.5">+ Create Vendor</button>
                <button onClick={() => setShowForm(false)} className="btn-outline px-6">Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
