import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import api from '../../services/api';
import toast from 'react-hot-toast';

const fmtAmt = n => `₹ ${Number(n||0).toLocaleString('en-IN', { maximumFractionDigits:0 })}`;
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export default function SellerDashboard() {
  const [period, setPeriod] = useState('this_month');
  const [year,   setYear]   = useState(new Date().getFullYear());

  const { data, isLoading } = useQuery({
    queryKey: ['seller-performance', period, year],
    queryFn:  () => api.get('/reports/seller-performance', { params: { period } }).then(r => r.data.data),
  });

  const sellers = data?.sellers || [];
  const maxRev  = Math.max(...sellers.map(s => s.revenue), 1);

  const rankMedal = (i) => ['🥇','🥈','🥉'][i] || `#${i+1}`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl text-navy-900">Seller Performance</h1>
          <p className="text-sm text-gray-400 mt-0.5">Revenue targets, collections and rankings</p>
        </div>
        <div className="flex gap-3 items-center">
          {['this_month','last_month','this_quarter','this_year'].map(p => (
            <button key={p} onClick={() => setPeriod(p)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${period===p?'bg-navy-900 text-white':'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}>
              {p.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase())}
            </button>
          ))}
          <button className="btn-outline text-sm px-4 py-2" onClick={() => toast.success('Exporting...')}>📤 Export</button>
        </div>
      </div>

      {/* Podium */}
      <div className="grid grid-cols-3 gap-4 max-w-2xl mx-auto">
        {[1,0,2].map(rank => {
          const s = sellers[rank];
          if (!s) return <div key={rank} className="card p-4 opacity-30 text-center"><div className="text-gray-300">—</div></div>;
          const pct = s.revenue > 0 && s.monthly_target > 0 ? Math.min(120, (s.revenue/s.monthly_target)*100) : 50;
          return (
            <div key={rank} className={`card overflow-hidden ${rank===0?'border-2 border-gold-400':''}`}>
              <div className="p-1 text-center font-display text-3xl" style={{ background: rank===0?'linear-gradient(135deg,#C8A84B,#E8C96B)':rank===1?'#E8E4DC':'#C8905A', paddingTop:'12px',paddingBottom:'12px' }}>
                {rankMedal(rank)}
              </div>
              <div className="p-4 text-center">
                <div className="font-semibold text-sm text-navy-900 mb-1">{s.seller_name}</div>
                <div className="font-display text-xl text-navy-900 mb-1">{fmtAmt(s.revenue)}</div>
                <div className="text-xs text-gray-400 mb-3">{s.invoice_count} invoices · {s.unique_clients} clients</div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden mb-1">
                  <div className="h-full rounded-full transition-all" style={{ width:`${Math.min(100,pct)}%`, background: pct>=100?'#1A7A4A':pct>=75?'#C8A84B':'#E07B39' }} />
                </div>
                <div className="text-xs font-mono" style={{ color: pct>=100?'#1A7A4A':pct>=75?'#C8A84B':'#E07B39' }}>{pct.toFixed(0)}% of target</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100 font-semibold text-sm text-navy-900">All Sellers — {period.replace(/_/g,' ')}</div>
        {isLoading ? (
          <div className="p-12 text-center text-gray-400 text-sm animate-pulse">Loading seller data...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr className="bg-navy-900">
                {['Rank','Seller','Invoices','Clients','Revenue','Collected','Outstanding','Target Achievement'].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60">{h}</th>
                ))}
              </tr></thead>
              <tbody>
                {sellers.map((s, i) => {
                  const revPct = maxRev > 0 ? (s.revenue/maxRev)*100 : 0;
                  const tgtPct = s.monthly_target > 0 ? Math.min(120, (s.revenue/s.monthly_target)*100) : 0;
                  return (
                    <tr key={s.seller_id} className={`border-t border-gray-50 hover:bg-gold-50/30 transition-colors ${i%2===0?'bg-white':'bg-gray-50/40'}`}>
                      <td className="px-4 py-3">
                        <div className="w-7 h-7 rounded-full flex items-center justify-center text-sm font-bold" style={{ background: i===0?'#C8A84B':i===1?'#C0C0C0':i===2?'#C8905A':'#F0EDE6', color: i<3?'#0F1F3D':'#5A5A4A' }}>{i+1}</div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-navy-900/10 flex items-center justify-center text-xs font-bold text-navy-900">{s.seller_name?.[0]}</div>
                          <div className="text-sm font-semibold text-navy-900">{s.seller_name}</div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-center text-navy-900">{s.invoice_count}</td>
                      <td className="px-4 py-3 font-mono text-sm text-center text-navy-900">{s.unique_clients}</td>
                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-navy-900 text-sm">{fmtAmt(s.revenue)}</div>
                        <div className="mt-1 h-1.5 w-24 bg-gray-100 rounded-full overflow-hidden">
                          <div className="h-full bg-navy-900 rounded-full" style={{ width:`${revPct}%` }} />
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-sm text-green-700">{fmtAmt(s.collected)}</td>
                      <td className="px-4 py-3 font-mono text-sm" style={{ color: parseFloat(s.outstanding||0)>0?'#C0392B':'#1A7A4A' }}>{fmtAmt(s.outstanding)}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div className="h-full rounded-full transition-all" style={{ width:`${Math.min(100,tgtPct)}%`, background: tgtPct>=100?'#1A7A4A':tgtPct>=75?'#C8A84B':'#E07B39' }} />
                          </div>
                          <span className="text-xs font-mono font-bold min-w-10" style={{ color: tgtPct>=100?'#1A7A4A':tgtPct>=75?'#C8A84B':'#E07B39' }}>{tgtPct.toFixed(0)}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {sellers.length === 0 && (
                  <tr><td colSpan={8} className="px-4 py-12 text-center text-sm text-gray-400">No seller data for this period</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
