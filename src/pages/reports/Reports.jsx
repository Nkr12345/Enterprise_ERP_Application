import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const REPORTS = [
  { id: 'daily_sales',    icon: '📊', label: 'Daily Sales',          cat: 'Sales',     desc: 'Day-wise sales with GST breakup',     endpoint: '/reports/sales/daily'         },
  { id: 'monthly_sales',  icon: '📈', label: 'Monthly Sales',         cat: 'Sales',     desc: 'Month-wise revenue trend',            endpoint: '/reports/sales/monthly'       },
  { id: 'client_wise',    icon: '👥', label: 'Client-wise Sales',     cat: 'Sales',     desc: 'Revenue by customer with rankings',   endpoint: '/reports/client-wise'         },
  { id: 'seller_perf',    icon: '🏆', label: 'Seller Performance',    cat: 'Sales',     desc: 'Target achievement & commissions',    endpoint: '/reports/seller-performance'  },
  { id: 'outstanding',    icon: '⚠️', label: 'Outstanding / Ageing',  cat: 'Collection',desc: '0-30, 31-60, 61-90, 90+ day buckets', endpoint: '/reports/outstanding'         },
  { id: 'collection',     icon: '💳', label: 'Collection Report',     cat: 'Collection',desc: 'Receipts by mode and date',           endpoint: '/reports/collection'          },
  { id: 'pl',             icon: '💰', label: 'Profit & Loss',         cat: 'Finance',   desc: 'Revenue vs cost, margins, net profit', endpoint: '/reports/pl'                 },
  { id: 'stock',          icon: '📦', label: 'Stock Report',          cat: 'Inventory', desc: 'Current stock with valuation',        endpoint: '/reports/stock'               },
  { id: 'gstr1',          icon: '🧾', label: 'GSTR-1 (Outward)',      cat: 'GST',       desc: 'B2B, B2C, HSN summary for filing',    endpoint: '/gst/gstr1'                   },
  { id: 'gstr3b',         icon: '📋', label: 'GSTR-3B Summary',       cat: 'GST',       desc: 'Tax payable after ITC deduction',     endpoint: '/gst/gstr3b'                  },
  { id: 'hsn_summary',    icon: '🔢', label: 'HSN Summary',           cat: 'GST',       desc: 'HSN-wise sales qty and tax',          endpoint: '/gst/hsn-summary'             },
];

const PERIODS = [
  { value: 'today',        label: 'Today'         },
  { value: 'this_week',    label: 'This Week'     },
  { value: 'this_month',   label: 'This Month'    },
  { value: 'last_month',   label: 'Last Month'    },
  { value: 'this_quarter', label: 'This Quarter'  },
  { value: 'this_year',    label: 'This Year'     },
  { value: 'custom',       label: 'Custom Range'  },
];

const fmtNum = n => Number(n || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 });
const fmtAmt = n => `₹ ${fmtNum(n)}`;
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN') : '—';

// ─── Sub-components per report type ───
function SalesTable({ data, type }) {
  if (!data) return null;
  if (type === 'daily_sales') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="bg-navy-900">
            {['Date','Invoices','Revenue','Taxable','GST'].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {(data.daily || []).map((r, i) => (
              <tr key={i} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                <td className="px-4 py-2.5 font-mono text-xs">{fmtDate(r.date)}</td>
                <td className="px-4 py-2.5 text-center font-mono">{r.invoice_count}</td>
                <td className="px-4 py-2.5 font-mono font-bold text-navy-900">{fmtAmt(r.revenue)}</td>
                <td className="px-4 py-2.5 font-mono text-gray-600">{fmtAmt(r.taxable)}</td>
                <td className="px-4 py-2.5 font-mono text-blue-700">{fmtAmt(r.gst)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr className="bg-navy-900">
            <td className="px-4 py-2.5 text-white/60 text-xs font-semibold">TOTAL</td>
            <td className="px-4 py-2.5 text-white font-mono text-center">{data.totals?.invoice_count}</td>
            <td className="px-4 py-2.5 text-gold-500 font-mono font-bold">{fmtAmt(data.totals?.revenue)}</td>
            <td className="px-4 py-2.5 text-white/70 font-mono">{fmtAmt(data.totals?.taxable)}</td>
            <td className="px-4 py-2.5 text-white/70 font-mono">{fmtAmt(data.totals?.gst)}</td>
          </tr></tfoot>
        </table>
      </div>
    );
  }
  if (type === 'outstanding') {
    return (
      <div className="space-y-4">
        {/* Ageing buckets */}
        <div className="grid grid-cols-5 gap-3">
          {[
            { key: 'current', label: 'Current',   color: '#1A7A4A' },
            { key: '1_30',    label: '1-30 Days', color: '#C8A84B' },
            { key: '31_60',   label: '31-60 Days',color: '#E07B39' },
            { key: '61_90',   label: '61-90 Days',color: '#C0392B' },
            { key: '90_plus', label: '90+ Days',  color: '#7B1F1F' },
          ].map(b => (
            <div key={b.key} className="card p-4 text-center" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor: b.color }}>
              <div className="font-display text-lg text-navy-900">{fmtAmt(data.ageing?.[b.key] || 0)}</div>
              <div className="text-xs text-gray-400">{b.label}</div>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-navy-900">
              {['Invoice','Client','Invoice Date','Due Date','Total','Paid','Balance','Overdue Days'].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {(data.invoices || []).map((r, i) => (
                <tr key={i} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                  <td className="px-4 py-2.5 font-mono text-xs text-navy-900 font-semibold">{r.invoice_number}</td>
                  <td className="px-4 py-2.5 text-sm">{r.client_name}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{fmtDate(r.invoice_date)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs" style={{ color: r.days_overdue > 0 ? '#C0392B' : '#1A7A4A' }}>{fmtDate(r.due_date)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{fmtAmt(r.grand_total)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs text-green-700">{fmtAmt(r.amount_paid)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-bold text-red-700">{fmtAmt(r.balance_due)}</td>
                  <td className="px-4 py-2.5 text-center">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.days_overdue > 90 ? 'bg-red-100 text-red-800' : r.days_overdue > 60 ? 'bg-orange-100 text-orange-800' : r.days_overdue > 30 ? 'bg-yellow-100 text-yellow-800' : 'bg-green-100 text-green-800'}`}>
                      {r.days_overdue > 0 ? `${r.days_overdue}d` : 'Current'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  if (type === 'pl') {
    const p = data.profit || {};
    const inc = data.income || {};
    const exp = data.expenses || {};
    return (
      <div className="grid grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="font-semibold text-sm text-navy-900 border-b border-gray-100 pb-2">📥 Income</div>
          {[['Gross Revenue', inc.gross_revenue], ['GST Collected', inc.gst_collected], ['Net Revenue (Taxable)', inc.net_revenue]].map(([l, v]) => (
            <div key={l} className="flex justify-between text-sm">
              <span className="text-gray-500">{l}</span>
              <span className="font-mono font-semibold text-navy-900">{fmtAmt(v)}</span>
            </div>
          ))}
          <div className="font-semibold text-sm text-navy-900 border-b border-gray-100 pb-2 pt-3">📤 Expenses</div>
          {[['Purchases / COGS', exp.purchases], ['Operating Expenses', exp.operating], ['Total Expenses', exp.total]].map(([l, v]) => (
            <div key={l} className="flex justify-between text-sm">
              <span className="text-gray-500">{l}</span>
              <span className="font-mono font-semibold text-red-700">{fmtAmt(v)}</span>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {[
            { label: 'Gross Profit', value: fmtAmt(p.gross_profit), sub: `Margin: ${p.gross_margin}%`, color: '#1A7A4A' },
            { label: 'Net Profit',   value: fmtAmt(p.net_profit),   sub: `Margin: ${p.net_margin}%`,  color: p.net_profit >= 0 ? '#1A7A4A' : '#C0392B' },
          ].map(({ label, value, sub, color }) => (
            <div key={label} className="card p-5 text-center" style={{ borderTopWidth:3, borderTopStyle:'solid', borderTopColor: color }}>
              <div className="text-xs text-gray-400 mb-1">{label}</div>
              <div className="font-display text-3xl mb-1" style={{ color }}>{value}</div>
              <div className="text-xs text-gray-400">{sub}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }
  if (type === 'seller_perf') {
    return (
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="bg-navy-900">
            {['Rank','Seller','Invoices','Revenue','Collected','Outstanding','Clients'].map(h => (
              <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
            ))}
          </tr></thead>
          <tbody>
            {(data.sellers || []).map((r, i) => (
              <tr key={i} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                <td className="px-4 py-2.5">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${i===0?'bg-gold-500 text-navy-950':i===1?'bg-gray-300 text-gray-700':i===2?'bg-orange-400 text-white':'bg-gray-100 text-gray-500'}`}>{i+1}</div>
                </td>
                <td className="px-4 py-2.5 font-semibold text-navy-900">{r.seller_name}</td>
                <td className="px-4 py-2.5 text-center font-mono">{r.invoice_count}</td>
                <td className="px-4 py-2.5 font-mono font-bold text-navy-900">{fmtAmt(r.revenue)}</td>
                <td className="px-4 py-2.5 font-mono text-green-700">{fmtAmt(r.collected)}</td>
                <td className="px-4 py-2.5 font-mono text-red-700">{fmtAmt(r.outstanding)}</td>
                <td className="px-4 py-2.5 text-center font-mono">{r.unique_clients}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  if (type === 'stock') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-4 gap-3">
          {[
            ['Total Value', fmtAmt(data.summary?.total_value), '#0F1F3D'],
            ['Out of Stock', data.summary?.out_of_stock, '#C0392B'],
            ['Low Stock',    data.summary?.low_stock,    '#E07B39'],
            ['Dead Stock',   data.summary?.dead_stock,   '#9A9A8A'],
          ].map(([l, v, color]) => (
            <div key={l} className="card p-4 text-center" style={{ borderTopWidth:2, borderTopStyle:'solid', borderTopColor: color }}>
              <div className="font-display text-xl text-navy-900">{v}</div>
              <div className="text-xs text-gray-400">{l}</div>
            </div>
          ))}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="bg-navy-900">
              {['Product','Category','Unit','Current Qty','Avg Cost','Stock Value','Status'].map(h => (
                <th key={h} className="px-4 py-2.5 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
              ))}
            </tr></thead>
            <tbody>
              {(data.items || []).slice(0, 50).map((r, i) => (
                <tr key={i} className={`border-t border-gray-50 ${i%2===0?'bg-white':'bg-gray-50/50'}`}>
                  <td className="px-4 py-2.5">
                    <div className="text-xs font-semibold text-navy-900">{r.product_name}</div>
                    <div className="text-xs text-gray-400 font-mono">{r.product_code}</div>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-gray-500">{r.category}</td>
                  <td className="px-4 py-2.5 text-xs font-mono">{r.unit}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-bold text-navy-900">{Number(r.current_qty||0).toLocaleString('en-IN')}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">₹{Number(r.avg_cost||0).toFixed(2)}</td>
                  <td className="px-4 py-2.5 font-mono text-xs font-semibold">{fmtAmt(r.stock_value)}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${r.stock_status==='in'?'bg-green-50 text-green-700':r.stock_status==='low'?'bg-orange-50 text-orange-700':r.stock_status==='out'?'bg-red-50 text-red-700':'bg-gray-100 text-gray-500'}`}>
                      {r.stock_status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  }
  // Generic JSON display for GST reports
  return (
    <div className="space-y-4">
      {data.summary && (
        <div className="grid grid-cols-4 gap-3">
          {Object.entries(data.summary).slice(0, 8).map(([k, v]) => (
            <div key={k} className="bg-gray-50 rounded-xl p-3">
              <div className="text-xs text-gray-400 mb-1 capitalize">{k.replace(/_/g,' ')}</div>
              <div className="text-sm font-bold font-mono text-navy-900">{typeof v === 'number' ? (k.includes('amount')||k.includes('total')||k.includes('revenue')||k.includes('gst') ? fmtAmt(v) : v.toLocaleString('en-IN')) : v}</div>
            </div>
          ))}
        </div>
      )}
      <pre className="bg-gray-50 rounded-xl p-4 text-xs font-mono overflow-auto max-h-96 text-gray-600">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}

export default function Reports() {
  const [active, setActive]   = useState(REPORTS[0]);
  const [period, setPeriod]   = useState('this_month');
  const [year,   setYear]     = useState(new Date().getFullYear());
  const [month,  setMonth]    = useState(new Date().getMonth() + 1);
  const [custom, setCustom]   = useState({ from: '', to: '' });
  const [catFilter, setCat]   = useState('All');

  const categories = ['All', ...new Set(REPORTS.map(r => r.cat))];

  const params = active.id === 'monthly_sales'
    ? { year }
    : active.id.startsWith('gstr') || active.id === 'hsn_summary'
    ? { month, year }
    : period === 'custom'
    ? { period, date_from: custom.from, date_to: custom.to }
    : { period };

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['report', active.id, params],
    queryFn:  () => api.get(active.endpoint, { params }).then(r => r.data.data),
    staleTime: 60000,
  });

  const handleExport = () => {
    toast.success(`Exporting ${active.label} as Excel...`);
    // TODO: Connect to Excel export endpoint
  };

  return (
    <div className="flex gap-5 min-h-full">
      {/* Left: Report picker */}
      <div className="w-64 flex-shrink-0">
        <div className="card overflow-hidden sticky top-6">
          <div className="px-4 py-3 bg-navy-900">
            <div className="font-semibold text-sm text-white">📑 Reports</div>
            <div className="text-xs text-white/40 mt-0.5">{REPORTS.length} reports available</div>
          </div>
          <div className="px-3 py-2 border-b border-gray-100 flex gap-1 flex-wrap">
            {categories.map(cat => (
              <button key={cat} onClick={() => setCat(cat)}
                      className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all ${catFilter === cat ? 'bg-navy-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="divide-y divide-gray-50 max-h-[calc(100vh-280px)] overflow-y-auto">
            {REPORTS.filter(r => catFilter === 'All' || r.cat === catFilter).map(r => (
              <button key={r.id} onClick={() => setActive(r)}
                      className={`w-full text-left px-4 py-3 hover:bg-gold-50/40 transition-colors ${active.id === r.id ? 'bg-gold-50 border-l-2 border-gold-500' : ''}`}>
                <div className="flex items-center gap-2.5">
                  <span className="text-base">{r.icon}</span>
                  <div>
                    <div className={`text-xs font-semibold ${active.id === r.id ? 'text-navy-900' : 'text-gray-700'}`}>{r.label}</div>
                    <div className="text-[10px] text-gray-400">{r.cat}</div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Report content */}
      <div className="flex-1 min-w-0 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl text-navy-900">{active.icon} {active.label}</h1>
            <p className="text-sm text-gray-400 mt-0.5">{active.desc}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={handleExport} className="btn-outline text-sm px-4 py-2">📥 Export Excel</button>
            <button onClick={() => refetch()} className="btn-outline text-sm px-4 py-2">🔄 Refresh</button>
            <button className="btn-primary text-sm px-4 py-2" onClick={() => toast.success('Scheduling report...')}>⏰ Schedule</button>
          </div>
        </div>

        {/* Filters */}
        <div className="card p-4 flex gap-3 flex-wrap items-center">
          {active.id === 'monthly_sales' ? (
            <div className="flex items-center gap-2">
              <label className="form-label mb-0">Year</label>
              <select className="form-input w-auto" value={year} onChange={e => setYear(e.target.value)}>
                {[2022,2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
              </select>
            </div>
          ) : active.id.startsWith('gstr') || active.id === 'hsn_summary' ? (
            <>
              <div className="flex items-center gap-2">
                <label className="form-label mb-0">Month</label>
                <select className="form-input w-auto" value={month} onChange={e => setMonth(e.target.value)}>
                  {Array.from({length:12},(_,i)=>i+1).map(m => <option key={m} value={m}>{new Date(2024,m-1).toLocaleString('en-IN',{month:'long'})}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-2">
                <label className="form-label mb-0">Year</label>
                <select className="form-input w-auto" value={year} onChange={e => setYear(e.target.value)}>
                  {[2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
                </select>
              </div>
            </>
          ) : (
            <>
              {PERIODS.map(p => (
                <button key={p.value} onClick={() => setPeriod(p.value)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${period === p.value ? 'bg-navy-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                  {p.label}
                </button>
              ))}
              {period === 'custom' && (
                <div className="flex gap-2 items-center">
                  <input type="date" className="form-input w-auto text-xs py-1.5" value={custom.from} onChange={e => setCustom(c=>({...c,from:e.target.value}))} />
                  <span className="text-gray-400 text-xs">to</span>
                  <input type="date" className="form-input w-auto text-xs py-1.5" value={custom.to} onChange={e => setCustom(c=>({...c,to:e.target.value}))} />
                </div>
              )}
            </>
          )}
        </div>

        {/* Report Output */}
        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="p-16 text-center">
              <div className="text-4xl mb-3 animate-pulse">📊</div>
              <div className="text-sm text-gray-400">Loading report data...</div>
            </div>
          ) : !data ? (
            <div className="p-16 text-center">
              <div className="text-4xl mb-3">🔍</div>
              <div className="font-semibold text-navy-900 mb-1">No data found</div>
              <div className="text-sm text-gray-400">Try changing the date range or filters</div>
            </div>
          ) : (
            <div className="p-5">
              <SalesTable data={data} type={active.id} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
