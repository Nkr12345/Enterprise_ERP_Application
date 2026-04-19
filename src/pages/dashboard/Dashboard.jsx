import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { dashboardApi } from '../../services/dashboard';
import { useAuthStore } from '../../store/authStore';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const fmt  = n => new Intl.NumberFormat('en-IN').format(Math.round(n||0));
const fmtL = n => { const l=(n||0)/100000; return l>=1?`₹${l.toFixed(1)}L`:`₹${fmt(n)}`; };
const fmtDate = d => d ? new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short'}) : '—';

const KpiCard = ({ icon, label, value, sub, color='#0F1F3D', trend, onClick }) => (
  <div onClick={onClick}
       className={`card p-5 border-t-2 hover:-translate-y-1 transition-all duration-200 hover:shadow-card-hover ${onClick?'cursor-pointer':''}`}
       style={{ borderTopColor: color }}>
    <div className="flex items-start justify-between mb-3">
      <div className="text-2xl">{icon}</div>
      {trend!=null && <span className={`text-xs font-bold px-2 py-0.5 rounded-full font-mono ${trend>=0?'bg-green-50 text-green-700':'bg-red-50 text-red-700'}`}>{trend>=0?'▲':'▼'} {Math.abs(trend)}%</span>}
    </div>
    <div className="font-display text-2xl text-navy-900 mb-1 leading-tight">{value}</div>
    <div className="text-xs text-gray-400">{label}</div>
    {sub && <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">{sub}</div>}
  </div>
);

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-navy-900 text-white rounded-xl p-3 text-xs shadow-xl">
      <div className="font-semibold mb-1">{label}</div>
      {payload.map((p, i) => (
        <div key={i} className="flex justify-between gap-4">
          <span style={{ color: p.color }}>{p.name}</span>
          <span className="font-mono">₹{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
};

export default function Dashboard() {
  const { user }  = useAuthStore();
  const navigate  = useNavigate();
  const hour      = new Date().getHours();
  const greeting  = hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';

  const { data: stats, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn:  () => dashboardApi.getStats().then(r => r.data.data),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
  const { data: chart } = useQuery({
    queryKey: ['dashboard-chart'],
    queryFn:  () => dashboardApi.getChartData({ months: 9 }).then(r => r.data.data.chart),
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const kpis = [
    { icon:'💰', label:'Sales — This Month',     value: fmtL(stats?.sales?.this_month),             sub:`vs ${fmtL(stats?.sales?.prev_month)} last month`, color:'#1A7A4A', trend: stats?.sales?.growth_pct, onClick:()=>navigate('/reports') },
    { icon:'💳', label:'Collections — This Month', value: fmtL(stats?.collections?.this_month),      sub:`${stats?.collections?.collection_rate||0}% collection rate`, color:'#C8A84B', trend: null, onClick:()=>navigate('/payments') },
    { icon:'⚠️', label:'Overdue Payments',          value: fmtL(stats?.overdue?.amount),              sub:'Needs immediate action', color:'#C0392B', trend: null, onClick:()=>navigate('/reports?tab=outstanding') },
    { icon:'👥', label:'Active Clients',            value: stats?.clients?.total||0,                  sub:`${stats?.clients?.new_this_month||0} new this month`, color:'#0F1F3D', trend: null, onClick:()=>navigate('/clients') },
    { icon:'📦', label:'Stock Alerts',              value: stats?.stock_alerts?.count||0,             sub:'Low + Out of stock', color:'#E07B39', trend: null, onClick:()=>navigate('/inventory') },
    { icon:'📈', label:'Invoices — This Month',     value: stats?.recent_invoices?.length||'—',       sub:'Recent activity', color:'#1A4A7A', trend: null, onClick:()=>navigate('/invoices') },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-400 mb-1">{greeting},</div>
          <h1 className="font-display text-2xl text-navy-900">{user?.first_name} {user?.last_name} 👋</h1>
        </div>
        <div className="flex gap-3">
          <button onClick={()=>navigate('/reports')} className="btn-outline text-sm px-4 py-2">📊 Reports</button>
          <button onClick={()=>navigate('/invoices/new')} className="btn-primary text-sm px-4 py-2">➕ New Invoice</button>
          <button onClick={()=>navigate('/quotations/new')} className="btn-gold text-sm px-4 py-2">⚡ New Quotation</button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((k, i) => <KpiCard key={i} {...k} />)}
      </div>

      {/* Chart + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Revenue chart */}
        <div className="lg:col-span-2 card p-5">
          <div className="flex items-center justify-between mb-5">
            <div>
              <div className="font-semibold text-sm text-navy-900">Revenue vs Collection</div>
              <div className="text-xs text-gray-400">Last 9 months</div>
            </div>
            <div className="flex gap-3 text-xs">
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded inline-block bg-navy-900" />Revenue</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-0.5 rounded inline-block bg-gold-500" />Collected</span>
            </div>
          </div>
          {chart?.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={chart} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#0F1F3D" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#0F1F3D" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="col" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#C8A84B" stopOpacity={0.15}/>
                    <stop offset="95%" stopColor="#C8A84B" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#F0EDE6" />
                <XAxis dataKey="month" tick={{ fontSize:11, fill:'#9A9A8A' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={n=>`₹${Math.round(n/100000)}L`} tick={{ fontSize:10, fill:'#9A9A8A' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="revenue"   name="Revenue"   stroke="#0F1F3D" strokeWidth={2} fill="url(#rev)" dot={false} />
                <Area type="monotone" dataKey="collected" name="Collected" stroke="#C8A84B" strokeWidth={2} fill="url(#col)" dot={false} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-56 flex items-center justify-center">
              {isLoading
                ? <div className="text-sm text-gray-400 animate-pulse">Loading chart data...</div>
                : <div className="text-center"><div className="text-4xl mb-2">📈</div><div className="text-sm text-gray-400">Sales data will appear after first invoice</div></div>}
            </div>
          )}
        </div>

        {/* Recent invoices */}
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="font-semibold text-sm text-navy-900">Recent Invoices</div>
            <button onClick={()=>navigate('/invoices')} className="text-xs text-gold-600 hover:text-gold-700 font-semibold">View all →</button>
          </div>
          <div className="divide-y divide-gray-50">
            {(stats?.recent_invoices||[]).length === 0 ? (
              <div className="p-8 text-center text-sm text-gray-400">No invoices yet</div>
            ) : (stats?.recent_invoices||[]).map((inv, i) => (
              <div key={i} onClick={()=>navigate(`/invoices/${inv.id}`)}
                   className="flex items-center gap-3 px-5 py-3 hover:bg-gold-50/30 cursor-pointer transition-colors">
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-bold font-mono text-navy-900 truncate">{inv.invoice_number}</div>
                  <div className="text-xs text-gray-400 truncate">{inv.client_name}</div>
                </div>
                <div className="text-right flex-shrink-0">
                  <div className="text-xs font-mono font-bold text-navy-900">₹{fmt(inv.grand_total)}</div>
                  <div className="text-[10px] text-gray-400">{fmtDate(inv.invoice_date)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Quick actions */}
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">⚡ Quick Actions</div>
          <div className="grid grid-cols-2 gap-2">
            {[
              { label:'New Invoice',   icon:'🧾', path:'/invoices/new'    },
              { label:'New Quotation', icon:'📝', path:'/quotations/new'  },
              { label:'Record Payment',icon:'💳', path:'/payments'        },
              { label:'New PO',        icon:'📦', path:'/purchase'        },
              { label:'Stock Report',  icon:'📊', path:'/reports'         },
              { label:'GST Filing',    icon:'🏛️', path:'/gst'            },
              { label:'Add Client',    icon:'👤', path:'/clients'         },
              { label:'New Challan',   icon:'🚛', path:'/challans'        },
            ].map(({ label, icon, path }) => (
              <button key={label} onClick={()=>navigate(path)}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-gray-50 hover:bg-navy-900/5 hover:border-navy-900/20 border border-transparent transition-all text-left">
                <span className="text-base">{icon}</span>
                <span className="text-xs font-medium text-navy-900">{label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Stock alerts */}
        <div className="card">
          <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
            <div className="font-semibold text-sm text-navy-900">🚨 Stock Alerts</div>
            <button onClick={()=>navigate('/inventory')} className="text-xs text-gold-600 hover:text-gold-700 font-semibold">View all →</button>
          </div>
          {stats?.stock_alerts?.count === 0 ? (
            <div className="p-8 text-center">
              <div className="text-3xl mb-2">✅</div>
              <div className="text-sm text-gray-400">All stock levels healthy</div>
            </div>
          ) : (
            <div className="px-5 py-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Products needing attention</span>
                <span className="font-display text-2xl text-red-700">{stats?.stock_alerts?.count||0}</span>
              </div>
              <button onClick={()=>navigate('/inventory?status=out')} className="w-full btn-outline text-sm py-2">View Out of Stock →</button>
              <button onClick={()=>navigate('/inventory?status=low')} className="w-full btn-outline text-sm py-2">View Low Stock →</button>
              <button onClick={()=>navigate('/purchase/new')} className="w-full btn-gold text-sm py-2">📦 Raise Purchase Order</button>
            </div>
          )}
        </div>

        {/* GST status */}
        <div className="card p-5">
          <div className="font-semibold text-sm text-navy-900 mb-4">🏛️ GST Status</div>
          <div className="space-y-3">
            {[
              { label:'GSTR-1 (Outward)',  status:'Pending', date:'20th of next month', color:'#E07B39' },
              { label:'GSTR-3B (Summary)', status:'Pending', date:'20th of next month', color:'#E07B39' },
              { label:'E-Invoice IRN',     status:'Active',  date:'Auto-generated',    color:'#1A7A4A' },
            ].map(({ label, status, date, color }) => (
              <div key={label} className="flex items-center justify-between py-2.5 border-b border-gray-50 last:border-0">
                <div>
                  <div className="text-sm font-medium text-navy-900">{label}</div>
                  <div className="text-xs text-gray-400">{date}</div>
                </div>
                <span className="text-xs font-bold px-2.5 py-1 rounded-full" style={{ background: color+'18', color }}>{status}</span>
              </div>
            ))}
            <button onClick={()=>navigate('/gst')} className="w-full btn-outline text-sm py-2 mt-2">📊 GST Dashboard →</button>
          </div>
        </div>
      </div>
    </div>
  );
}
