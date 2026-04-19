// Reusable KPI card
export default function KPICard({ icon, label, value, sub, color = '#0F1F3D', trend, onClick }) {
  return (
    <div onClick={onClick}
         className={`card p-5 relative overflow-hidden border-t-2 transition-all duration-200 hover:-translate-y-1 hover:shadow-card-hover ${onClick ? 'cursor-pointer' : ''}`}
         style={{ borderTopColor: color }}>
      <div className="flex items-start justify-between mb-3">
        <div className="text-2xl">{icon}</div>
        {trend !== undefined && trend !== null && (
          <span className={`text-xs font-bold px-2 py-0.5 rounded-full font-mono ${trend >= 0 ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
            {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
          </span>
        )}
      </div>
      <div className="font-display text-2xl text-navy-900 mb-1 leading-tight">{value}</div>
      <div className="text-xs text-gray-400">{label}</div>
      {sub && <div className="text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100">{sub}</div>}
    </div>
  );
}
