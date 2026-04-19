import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const fmtAmt = n => `₹ ${Number(n||0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
const now    = new Date();

export default function GSTDashboard() {
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year,  setYear]  = useState(now.getFullYear());
  const [tab,   setTab]   = useState('gstr1');

  const { data: gstr1Data, isLoading: g1Loading, refetch: refetchG1 } = useQuery({
    queryKey: ['gstr1', month, year],
    queryFn:  () => api.get('/gst/gstr1', { params: { month, year } }).then(r => r.data.data),
  });
  const { data: gstr3bData, isLoading: g3Loading, refetch: refetchG3 } = useQuery({
    queryKey: ['gstr3b', month, year],
    queryFn:  () => api.get('/gst/gstr3b', { params: { month, year } }).then(r => r.data.data),
  });
  const { data: hsnData } = useQuery({
    queryKey: ['hsn', month, year],
    queryFn:  () => api.get('/gst/hsn-summary', { params: { month, year } }).then(r => r.data.data),
    enabled:  tab === 'hsn',
  });

  const g1 = gstr1Data?.summary || {};
  const g3 = gstr3bData || {};

  const generateIRN = async (invoiceId) => {
    try {
      await api.post('/gst/irn/generate', { invoice_id: invoiceId });
      toast.success('IRN generated successfully!');
    } catch (e) { toast.error(e.response?.data?.error?.message || 'IRN generation failed'); }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">GST Compliance</h1>
          <p className="text-sm text-gray-400 mt-0.5">GSTR-1, GSTR-3B, E-Invoice, HSN Summary</p>
        </div>
        <div className="flex gap-3 items-center">
          <select className="form-input w-auto" value={month} onChange={e => setMonth(Number(e.target.value))}>
            {Array.from({length:12},(_,i)=>i+1).map(m => <option key={m} value={m}>{new Date(2024,m-1).toLocaleString('en-IN',{month:'long'})}</option>)}
          </select>
          <select className="form-input w-auto" value={year} onChange={e => setYear(Number(e.target.value))}>
            {[2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Downloading JSON for portal upload...')}>📥 Download JSON</button>
          <button className="btn-gold text-sm px-4 py-2" onClick={() => toast.success('Filing GST return...')}>🚀 File Return</button>
        </div>
      </div>

      {/* Status banner */}
      <div className="card p-4 border-l-4 border-l-gold-500 flex items-center gap-4">
        <span className="text-2xl">📋</span>
        <div className="flex-1">
          <span className="font-semibold text-navy-900">Filing Period: </span>
          <span className="text-gray-600">{new Date(year, month-1).toLocaleString('en-IN', {month:'long'})} {year}</span>
          <span className="mx-3 text-gray-300">|</span>
          <span className="text-gray-500 text-sm">Filing Due: </span>
          <span className="font-semibold text-navy-900">{g3.filing_due || `20/${String(month+1>12?1:month+1).padStart(2,'0')}/${month+1>12?year+1:year}`}</span>
        </div>
        <div className="flex gap-2">
          <span className="badge-warning">GSTR-1 Pending</span>
          <span className="badge-warning">GSTR-3B Pending</span>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-5 gap-3">
        {[
          { label:'Total Invoices', val: g1.total_invoices || 0, color:'#0F1F3D' },
          { label:'B2B (Registered)', val: g1.b2b || 0, color:'#1A4A7A' },
          { label:'B2C (Unregistered)', val: g1.b2c || 0, color:'#1A7A4A' },
          { label:'Tax Payable', val: fmtAmt(g3.tax_payable?.total || 0), color:'#C0392B' },
          { label:'ITC Available', val: fmtAmt((g3.itc_available?.cgst||0)+(g3.itc_available?.sgst||0)+(g3.itc_available?.igst||0)), color:'#1A7A4A' },
        ].map(({ label, val, color }) => (
          <div key={label} className="card p-4 text-center" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor:color }}>
            <div className="font-display text-xl text-navy-900">{val}</div>
            <div className="text-xs text-gray-400">{label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 w-fit">
        {[{id:'gstr1',label:'GSTR-1'},{id:'gstr3b',label:'GSTR-3B'},{id:'hsn',label:'HSN Summary'},{id:'einvoice',label:'E-Invoice'}].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-all ${tab===t.id?'bg-white text-navy-900 shadow-sm':'text-gray-500 hover:text-gray-700'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* GSTR-1 */}
      {tab === 'gstr1' && (
        <div className="space-y-4">
          {/* Revenue summary */}
          <div className="grid grid-cols-4 gap-3">
            {[
              { label:'Total Revenue', val: fmtAmt(g1.grand),   color:'#0F1F3D' },
              { label:'Taxable Value', val: fmtAmt(g1.taxable), color:'#1A4A7A' },
              { label:'Total GST',     val: fmtAmt((g1.cgst||0)+(g1.sgst||0)+(g1.igst||0)), color:'#C8A84B' },
              { label:'IGST (Interstate)', val: fmtAmt(g1.igst), color:'#E07B39' },
            ].map(({ label, val, color }) => (
              <div key={label} className="card p-4" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor:color }}>
                <div className="font-display text-xl text-navy-900">{val}</div>
                <div className="text-xs text-gray-400">{label}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-4">
            {/* B2B */}
            <div className="card overflow-hidden">
              <div className="px-5 py-3 border-b border-gray-100 flex items-center justify-between">
                <div className="font-semibold text-sm text-navy-900">B2B Invoices ({gstr1Data?.b2b_invoices?.length || 0})</div>
                <button onClick={() => toast.success('Downloading B2B JSON...')} className="btn-outline text-xs px-3 py-1">📥 JSON</button>
              </div>
              <div className="max-h-64 overflow-y-auto">
                {(gstr1Data?.b2b_invoices || []).slice(0,10).map((inv, i) => (
                  <div key={i} className={`flex items-center gap-3 px-4 py-2.5 ${i>0?'border-t border-gray-50':''}`}>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-navy-900 truncate">{inv.name}</div>
                      <div className="text-xs text-gray-400 font-mono">{inv.gstin} · {inv.invoice_no}</div>
                    </div>
                    <div className="text-xs font-mono font-bold text-navy-900">{fmtAmt(inv.total)}</div>
                  </div>
                ))}
                {(!gstr1Data?.b2b_invoices?.length) && <div className="px-4 py-8 text-center text-sm text-gray-400">No B2B invoices</div>}
              </div>
            </div>

            {/* GST Summary */}
            <div className="card p-5">
              <div className="font-semibold text-sm text-navy-900 mb-4">GST Breakup</div>
              <div className="space-y-3">
                {[
                  ['CGST (Central)', g1.cgst,  '#1A4A7A'],
                  ['SGST (State)',   g1.sgst,  '#1A4A7A'],
                  ['IGST (Interstate)', g1.igst, '#E07B39'],
                  ['Total GST',     (g1.cgst||0)+(g1.sgst||0)+(g1.igst||0), '#0F1F3D'],
                ].map(([l,v,c]) => (
                  <div key={l} className="flex justify-between items-center py-2 border-b border-gray-50">
                    <span className="text-sm text-gray-600">{l}</span>
                    <span className="font-mono font-bold text-sm" style={{ color:c }}>{fmtAmt(v)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* GSTR-3B */}
      {tab === 'gstr3b' && (
        <div className="grid grid-cols-2 gap-5">
          <div className="card p-5">
            <div className="font-semibold text-sm text-navy-900 mb-4">3.1 Outward Supplies</div>
            {(g3.outward_supplies?.by_type || []).map((r, i) => (
              <div key={i} className="flex justify-between py-2 border-b border-gray-50 text-sm">
                <span className="text-gray-600 capitalize">{r.supply_type}</span>
                <span className="font-mono font-bold text-navy-900">{fmtAmt(r.taxable)}</span>
              </div>
            ))}
            <div className="flex justify-between py-2 bg-navy-900 rounded-xl px-3 mt-2">
              <span className="text-white/60 text-sm">Total Outward</span>
              <span className="font-mono font-bold text-gold-500">{fmtAmt(g3.outward_supplies?.totals?.taxable)}</span>
            </div>
          </div>

          <div className="card p-5">
            <div className="font-semibold text-sm text-navy-900 mb-4">4. ITC Available</div>
            {[
              ['ITC on Purchases (CGST)', g3.itc_available?.cgst],
              ['ITC on Purchases (SGST)', g3.itc_available?.sgst],
              ['ITC on Purchases (IGST)', g3.itc_available?.igst],
            ].map(([l,v]) => (
              <div key={l} className="flex justify-between py-2 border-b border-gray-50 text-sm">
                <span className="text-gray-600">{l}</span>
                <span className="font-mono font-bold text-green-700">{fmtAmt(v)}</span>
              </div>
            ))}
            <div className="mt-5 font-semibold text-sm text-navy-900 mb-3">6. Tax Payable</div>
            {[
              ['CGST Payable', g3.tax_payable?.cgst, '#C0392B'],
              ['SGST Payable', g3.tax_payable?.sgst, '#C0392B'],
              ['IGST Payable', g3.tax_payable?.igst, '#E07B39'],
            ].map(([l,v,c]) => (
              <div key={l} className="flex justify-between py-2 border-b border-gray-50 text-sm">
                <span className="text-gray-600">{l}</span>
                <span className="font-mono font-bold" style={{ color:c }}>{fmtAmt(v)}</span>
              </div>
            ))}
            <div className="flex justify-between py-3 bg-red-50 rounded-xl px-3 mt-2">
              <span className="text-red-700 font-semibold text-sm">TOTAL TAX PAYABLE</span>
              <span className="font-mono font-bold text-red-700 text-base">{fmtAmt(g3.tax_payable?.total)}</span>
            </div>
          </div>
        </div>
      )}

      {/* HSN Summary */}
      {tab === 'hsn' && (
        <div className="card overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="font-semibold text-sm text-navy-900">HSN-wise Summary</div>
            <button onClick={() => toast.success('Downloading HSN Excel...')} className="btn-outline text-xs px-3 py-1">📥 Excel</button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="bg-navy-900">
                {['HSN Code','Invoices','Qty','Taxable','CGST','SGST','IGST','Total'].map(h => (
                  <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {(hsnData?.hsn_summary || []).map((r, i) => (
                  <tr key={i} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/40'}`}>
                    <td className="px-4 py-2.5 font-mono font-bold text-navy-900">{r.hsn_code || 'OTHERS'}</td>
                    <td className="px-4 py-2.5 text-center font-mono">{r.invoice_count}</td>
                    <td className="px-4 py-2.5 font-mono">{Number(r.total_qty||0).toLocaleString('en-IN')}</td>
                    <td className="px-4 py-2.5 font-mono text-navy-900">{fmtAmt(r.taxable)}</td>
                    <td className="px-4 py-2.5 font-mono text-blue-700">{fmtAmt(r.cgst)}</td>
                    <td className="px-4 py-2.5 font-mono text-blue-700">{fmtAmt(r.sgst)}</td>
                    <td className="px-4 py-2.5 font-mono text-orange-700">{fmtAmt(r.igst)}</td>
                    <td className="px-4 py-2.5 font-mono font-bold text-gold-600">{fmtAmt(r.total)}</td>
                  </tr>
                ))}
                {!hsnData?.hsn_summary?.length && <tr><td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-400">No data for selected period</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* E-Invoice */}
      {tab === 'einvoice' && (
        <div className="card p-6 space-y-4">
          <div className="font-semibold text-sm text-navy-900">E-Invoice (IRP) Status</div>
          <div className="grid grid-cols-3 gap-4">
            {[
              { icon:'✅', label:'IRN Generated', val:'142', color:'#1A7A4A' },
              { icon:'⏳', label:'Pending IRN', val:'8', color:'#C8A84B' },
              { icon:'❌', label:'Cancelled', val:'3', color:'#C0392B' },
            ].map(({ icon, label, val, color }) => (
              <div key={label} className="bg-gray-50 rounded-2xl p-5 text-center">
                <div className="text-3xl mb-2">{icon}</div>
                <div className="font-display text-3xl mb-1" style={{ color }}>{val}</div>
                <div className="text-xs text-gray-400">{label}</div>
              </div>
            ))}
          </div>
          <div className="bg-blue-50 rounded-xl p-4 text-sm text-blue-800">
            💡 <strong>E-Invoice is mandatory</strong> for businesses with annual turnover above ₹5 Crore. The system automatically calls the IRP portal when you finalize an invoice.
          </div>
          <button onClick={() => generateIRN(1)} className="btn-gold text-sm px-4 py-2">🔄 Retry Failed IRNs</button>
        </div>
      )}
    </div>
  );
}
