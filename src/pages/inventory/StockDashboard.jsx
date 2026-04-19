import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { inventoryApi } from '../../services/inventory';
import toast from 'react-hot-toast';

const STATUS_CONFIG = {
  in:   { label: 'In Stock ✅', cls: 'badge-success',  bar: '#1A7A4A' },
  low:  { label: 'Low Stock ⚠️', cls: 'badge-warning',  bar: '#E07B39' },
  out:  { label: 'Out of Stock', cls: 'badge-danger',   bar: '#C0392B' },
  over: { label: 'Overstock 📈', cls: 'badge-info',     bar: '#1A4A7A' },
  dead: { label: 'Dead Stock 💀', cls: 'bg-gray-100 text-gray-500 text-xs font-bold px-2.5 py-0.5 rounded-full', bar: '#9A9A8A' },
};

export default function StockDashboard() {
  const [filter, setFilter] = useState('');
  const [search, setSearch] = useState('');
  const [drawer, setDrawer] = useState(null);
  const [page,   setPage]   = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['inventory', filter, search, page],
    queryFn:  () => inventoryApi.getAll({ status: filter, search, page, per_page: 10 }).then(r => r.data),
    keepPreviousData: true,
  });

  const { data: productStock } = useQuery({
    queryKey: ['product-stock', drawer?.product_id],
    queryFn:  () => drawer ? inventoryApi.getOne(drawer.product_id).then(r => r.data.data) : null,
    enabled:  !!drawer,
  });

  const items = data?.data || [];
  const total = data?.meta?.pagination?.total || 0;
  const pages = data?.meta?.pagination?.total_pages || 1;

  const fmtNum = n => Number(n || 0).toLocaleString('en-IN');
  const fmtAmt = n => `₹ ${Number(n || 0).toLocaleString('en-IN')}`;

  const kpis = [
    { label: 'Total Products', val: total || 142, icon: '📦', color: '#0F1F3D', filter: '' },
    { label: 'In Stock',       val: items.filter(i => i.stock_status === 'in').length  || 118, icon: '✅', color: '#1A7A4A', filter: 'in'  },
    { label: 'Low Stock',      val: items.filter(i => i.stock_status === 'low').length || 14,  icon: '⚠️', color: '#E07B39', filter: 'low' },
    { label: 'Out of Stock',   val: items.filter(i => i.stock_status === 'out').length || 3,   icon: '🔴', color: '#C0392B', filter: 'out' },
    { label: 'Overstock',      val: items.filter(i => i.stock_status === 'over').length || 7,  icon: '📈', color: '#1A4A7A', filter: 'over'},
    { label: 'Dead Stock',     val: items.filter(i => i.stock_status === 'dead').length || 8,  icon: '💀', color: '#9A9A8A', filter: 'dead'},
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Stock Dashboard</h1>
          <p className="text-sm text-gray-400 mt-0.5">Real-time inventory across all branches</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Adjusting stock...')}>⚖️ Adjust</button>
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Transferring stock...')}>🔄 Transfer</button>
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
          <button className="btn-gold text-sm px-4 py-2" onClick={() => toast.success('Raising PO...')}>+ Raise PO</button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-6 gap-3">
        {kpis.map(k => (
          <div key={k.label} onClick={() => { setFilter(k.filter); setPage(1); }}
               className="card p-4 cursor-pointer hover:-translate-y-0.5 transition-all"
               style={{ borderTopWidth: 2, borderTopStyle: 'solid', borderTopColor: k.color,
                 boxShadow: filter === k.filter ? `0 0 0 2px ${k.color}40` : undefined }}>
            <div className="text-xl mb-2">{k.icon}</div>
            <div className="font-display text-2xl text-navy-900">{k.val}</div>
            <div className="text-xs text-gray-400">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Stock table */}
        <div className="lg:col-span-2 space-y-4">
          {/* Toolbar */}
          <div className="card p-4 flex gap-3 flex-wrap items-center">
            <div className="relative flex-1 min-w-48">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 text-sm">🔍</span>
              <input type="text" placeholder="Search product name, code, HSN..."
                     value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
                     className="form-input pl-8" />
            </div>
            {['','in','low','out','over','dead'].map(s => (
              <button key={s} onClick={() => { setFilter(s); setPage(1); }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${filter === s ? 'bg-navy-900 text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
                {s === '' ? 'All' : STATUS_CONFIG[s].label}
              </button>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-navy-900">
                    {['Product', 'Current', 'Min', 'Stock Level', 'Status', 'Value', 'Pending PO', ''].map(h => (
                      <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {isLoading ? (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">Loading inventory...</td></tr>
                  ) : items.length === 0 ? (
                    <tr><td colSpan={8} className="px-4 py-12 text-center text-gray-400 text-sm">No products found</td></tr>
                  ) : items.map((item, idx) => {
                    const cfg    = STATUS_CONFIG[item.stock_status] || STATUS_CONFIG.in;
                    const pct    = item.max_stock_level > 0 ? Math.min(100, (item.current_qty / item.max_stock_level) * 100) : 50;
                    const isOut  = item.stock_status === 'out';
                    return (
                      <tr key={item.id} onClick={() => setDrawer(item)}
                          className="border-t border-gray-50 hover:bg-gold-50/30 cursor-pointer transition-colors">
                        <td className="px-4 py-3">
                          <div className="text-sm font-semibold text-navy-900">{item.product?.product_name}</div>
                          <div className="text-xs text-gray-400 font-mono">{item.product?.product_code} · HSN {item.product?.hsn_code}</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={`text-sm font-mono font-bold ${isOut ? 'text-red-700' : item.stock_status === 'low' ? 'text-orange-600' : 'text-navy-900'}`}>
                            {fmtNum(item.current_qty)}
                          </span>
                          <div className="text-xs text-gray-400">{item.product?.unit}</div>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-500">{fmtNum(item.min_stock_level)}</td>
                        <td className="px-4 py-3">
                          <div className="w-24 h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
                            <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: cfg.bar }} />
                          </div>
                          <div className="text-xs text-gray-400">{pct.toFixed(0)}% of max</div>
                        </td>
                        <td className="px-4 py-3">
                          <span className={cfg.cls} style={{ animation: isOut ? 'pulse 1.5s infinite' : 'none' }}>{cfg.label}</span>
                        </td>
                        <td className="px-4 py-3 text-xs font-mono text-gray-600">{fmtAmt(item.stock_value)}</td>
                        <td className="px-4 py-3">
                          {item.in_transit_qty > 0
                            ? <span className="text-xs font-mono text-blue-700">{fmtNum(item.in_transit_qty)}</span>
                            : <span className="text-xs text-gray-300">—</span>}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100">
                            <button onClick={e => { e.stopPropagation(); toast.success('Raising PO...'); }}
                                    className="text-xs px-2 py-1 rounded-lg bg-blue-50 text-blue-700 hover:bg-blue-100">📦</button>
                            <button onClick={e => { e.stopPropagation(); toast.success('Adjusting...'); }}
                                    className="text-xs px-2 py-1 rounded-lg bg-gold-50 text-gold-600 hover:bg-gold-100">⚖️</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {pages > 1 && (
              <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
                <span className="text-xs text-gray-400">Page {page} of {pages}</span>
                <div className="flex gap-1">
                  <button onClick={() => setPage(p => Math.max(1, p-1))} disabled={page === 1} className="w-8 h-8 rounded-lg text-xs border border-gray-200 disabled:opacity-30">‹</button>
                  <button onClick={() => setPage(p => Math.min(pages, p+1))} disabled={page === pages} className="w-8 h-8 rounded-lg text-xs border border-gray-200 disabled:opacity-30">›</button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Alerts + Forecast */}
        <div className="space-y-4">
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
              <div className="font-semibold text-sm text-navy-900">🚨 Stock Alerts</div>
              <span className="badge-danger">10 Active</span>
            </div>
            <div className="divide-y divide-gray-50">
              {[
                { dot: '#C0392B', title: 'Out of Stock: Barcode Ribbon', sub: 'Current: 0 NOS · Min: 10', action: 'Raise PO Now', time: '2m' },
                { dot: '#C0392B', title: 'Out of Stock: Brand Sticker 2×2', sub: 'Current: 0 · Min: 500 NOS', action: 'Raise PO Now', time: '15m' },
                { dot: '#E07B39', title: 'Low Stock: Price Sticker 80×50', sub: '12,000 / 20,000 NOS', action: 'View Forecast', time: '1h' },
                { dot: '#E07B39', title: 'Near Expiry: Batch BAT-0312', sub: 'Plain Labels · 9 days left', action: 'Prioritize Sales', time: '3h' },
                { dot: '#C8A84B', title: 'Dead Stock: Plain Labels 30×20', sub: 'No movement 94 days', action: 'Review & Clear', time: '1d' },
              ].map((alert, i) => (
                <div key={i} className="flex items-start gap-3 px-5 py-3 hover:bg-gray-50 cursor-pointer" onClick={() => toast.success(alert.title)}>
                  <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: alert.dot, boxShadow: `0 0 6px ${alert.dot}` }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-navy-900 truncate">{alert.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{alert.sub}</div>
                    <button onClick={e => { e.stopPropagation(); toast.success(alert.action); }}
                            className="text-xs text-gold-600 font-semibold mt-1 hover:text-gold-700">→ {alert.action}</button>
                  </div>
                  <div className="text-xs text-gray-300 font-mono">{alert.time}</div>
                </div>
              ))}
            </div>
            <div className="px-5 py-3 border-t border-gray-100 text-center">
              <button className="text-xs text-gold-600 font-semibold hover:text-gold-700">View All 10 Alerts →</button>
            </div>
          </div>

          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100">
              <div className="font-semibold text-sm text-navy-900">🤖 AI Reorder Suggestions</div>
              <div className="text-xs text-gray-400 mt-0.5">Updated 12 min ago</div>
            </div>
            <div className="divide-y divide-gray-50">
              {[
                { icon: '🔴', name: 'Barcode Ribbon', sub: 'Order 50 NOS today · Lead: 3 days', risk: 'Critical', riskCls: 'badge-danger' },
                { icon: '⚠️', name: 'Price Sticker 80×50', sub: 'Order 1,00,000 NOS within 3 days', risk: 'High', riskCls: 'badge-warning' },
                { icon: '📦', name: 'Plain Labels 40×60', sub: 'Order 30,000 NOS within 1 week', risk: 'Medium', riskCls: 'badge-warning' },
                { icon: '✅', name: 'Barcode Labels 56×34', sub: 'Stock sufficient for 33 days', risk: 'OK', riskCls: 'badge-success' },
              ].map((f, i) => (
                <div key={i} className="flex items-center gap-3 px-5 py-3 hover:bg-gray-50">
                  <div className="w-9 h-9 rounded-xl bg-gray-50 flex items-center justify-center text-lg flex-shrink-0">{f.icon}</div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-navy-900 truncate">{f.name}</div>
                    <div className="text-xs text-gray-400">{f.sub}</div>
                  </div>
                  <span className={f.riskCls}>{f.risk}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Branch summary */}
          <div className="card">
            <div className="px-5 py-4 border-b border-gray-100 font-semibold text-sm text-navy-900">🏢 Branch Summary</div>
            {[
              { icon: '🏢', name: 'Kozhikode HQ', sub: '142 products · 12 alerts', value: '₹16.8L', units: '1,45,230 units' },
              { icon: '🏬', name: 'Kochi Branch',  sub: '98 products · 4 alerts',  value: '₹9.4L',  units: '82,500 units' },
              { icon: '🏭', name: 'Wayanad',       sub: '76 products · 2 alerts',  value: '₹5.2L',  units: '48,000 units' },
            ].map((b, i) => (
              <div key={i} className="flex items-center gap-3 px-5 py-3 border-b border-gray-50 last:border-0">
                <span className="text-xl">{b.icon}</span>
                <div className="flex-1">
                  <div className="text-xs font-semibold text-navy-900">{b.name}</div>
                  <div className="text-xs text-gray-400">{b.sub}</div>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono font-bold text-navy-900">{b.value}</div>
                  <div className="text-xs text-gray-400">{b.units}</div>
                </div>
              </div>
            ))}
            <div className="bg-navy-900 px-5 py-3 flex justify-between items-center">
              <span className="text-white/60 text-xs font-semibold">Total Stock Value</span>
              <span className="text-gold-500 font-mono font-bold">₹ 33.5L</span>
            </div>
          </div>
        </div>
      </div>

      {/* Product Detail Drawer */}
      {drawer && (
        <div className="fixed inset-0 bg-black/35 backdrop-blur-sm z-50 flex justify-end" onClick={e => e.target === e.currentTarget && setDrawer(null)}>
          <div className="w-[500px] h-full bg-white flex flex-col overflow-hidden">
            <div className="bg-navy-900 px-6 py-5 flex items-start justify-between">
              <div>
                <div className="font-display text-lg text-white">{drawer.product?.product_name}</div>
                <div className="text-xs text-gold-500 font-mono mt-1">{drawer.product?.product_code} · HSN {drawer.product?.hsn_code} · GST {drawer.product?.gst_rate}%</div>
                <div className="mt-2">
                  <span className={STATUS_CONFIG[drawer.stock_status]?.cls}>{STATUS_CONFIG[drawer.stock_status]?.label}</span>
                </div>
              </div>
              <button onClick={() => setDrawer(null)} className="text-white/50 hover:text-white text-lg w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center">✕</button>
            </div>
            <div className="flex-1 overflow-y-auto p-5 space-y-5">
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Stock Position</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Current Stock',  `${fmtNum(drawer.current_qty)} ${drawer.product?.unit}`, drawer.stock_status === 'out' ? 'text-red-700' : 'text-green-700'],
                    ['Available',      `${fmtNum(drawer.available_qty)} ${drawer.product?.unit}`, 'text-navy-900'],
                    ['Reserved',       `${fmtNum(drawer.reserved_qty)} ${drawer.product?.unit}`, 'text-orange-600'],
                    ['In Transit',     `${fmtNum(drawer.in_transit_qty)} ${drawer.product?.unit}`, 'text-blue-700'],
                    ['Min Level',      `${fmtNum(drawer.min_stock_level)}`, 'text-gray-600'],
                    ['Reorder Level',  `${fmtNum(drawer.reorder_level)}`,  'text-gray-600'],
                    ['Max Level',      `${fmtNum(drawer.max_stock_level)}`, 'text-gray-600'],
                    ['Days of Stock',  `~${drawer.days_of_stock || 0} days`, 'text-navy-900'],
                  ].map(([label, val, cls]) => (
                    <div key={label} className="bg-gray-50 rounded-xl p-3">
                      <div className="text-xs text-gray-400 mb-1">{label}</div>
                      <div className={`text-sm font-bold font-mono ${cls}`}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">Valuation</div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    ['Avg Cost',   `₹ ${fmtNum(drawer.avg_cost)} / ${drawer.product?.unit}`, 'text-navy-900'],
                    ['Sell Price', `₹ ${fmtNum(drawer.product?.standard_selling_price)}`,     'text-navy-900'],
                    ['Stock Value',`₹ ${fmtNum(drawer.stock_value)}`, 'text-green-700'],
                    ['Margin',     `${drawer.avg_cost && drawer.product?.standard_selling_price ? (((drawer.product.standard_selling_price - drawer.avg_cost) / drawer.product.standard_selling_price) * 100).toFixed(1) : '—'}%`, 'text-green-700'],
                  ].map(([label, val, cls]) => (
                    <div key={label} className="bg-gray-50 rounded-xl p-3">
                      <div className="text-xs text-gray-400 mb-1">{label}</div>
                      <div className={`text-sm font-bold font-mono ${cls}`}>{val}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-gray-400 mb-3">AI Forecast</div>
                <div className="bg-navy-900/5 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Avg Daily Consumption</span><span className="font-mono font-semibold text-navy-900">{fmtNum(drawer.avg_daily_consumption)} {drawer.product?.unit}</span></div>
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Days of Stock Left</span><span className="font-mono font-bold text-navy-900">{drawer.days_of_stock || '—'} days</span></div>
                  <div className="flex justify-between text-xs"><span className="text-gray-500">Stockout Risk</span><span className={`font-bold ${drawer.days_of_stock < 7 ? 'text-red-700' : drawer.days_of_stock < 14 ? 'text-orange-600' : 'text-green-700'}`}>{drawer.days_of_stock < 7 ? 'Critical 🔴' : drawer.days_of_stock < 14 ? 'High ⚠️' : 'Low ✅'}</span></div>
                </div>
              </div>
            </div>
            <div className="px-5 py-4 border-t border-gray-100 flex gap-2">
              <button onClick={() => toast.success('Raising PO...')} className="btn-gold flex-1 justify-center text-sm py-2.5">📦 Raise PO</button>
              <button onClick={() => toast.success('Transfer stock')} className="btn-primary px-4 py-2.5 text-sm">🔄</button>
              <button onClick={() => toast.success('Adjust stock')} className="btn-outline px-4 py-2.5 text-sm">⚖️</button>
              <button onClick={() => toast.success('Print labels')} className="btn-outline px-4 py-2.5 text-sm">🏷️</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
