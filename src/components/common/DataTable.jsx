// Reusable data table with pagination
export default function DataTable({ columns, data, loading, onRowClick, emptyIcon = '📄', emptyText = 'No records found', page, pages, onPageChange }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-navy-900">
              {columns.map(col => (
                <th key={col.key} className="px-4 py-3 text-left text-[10px] font-semibold uppercase tracking-widest text-white/60" style={{ width: col.width }}>
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center text-sm text-gray-400">
                <div className="animate-pulse">Loading...</div>
              </td></tr>
            ) : data.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-4 py-12 text-center">
                <div className="text-4xl mb-2">{emptyIcon}</div>
                <div className="text-sm text-gray-400">{emptyText}</div>
              </td></tr>
            ) : data.map((row, i) => (
              <tr key={row.id || i}
                  onClick={() => onRowClick && onRowClick(row)}
                  className={`border-t border-gray-50 transition-colors ${onRowClick ? 'cursor-pointer hover:bg-gold-50/30' : ''} ${i%2===0 ? 'bg-white' : 'bg-gray-50/40'}`}>
                {columns.map(col => (
                  <td key={col.key} className="px-4 py-3">
                    {col.render ? col.render(row[col.key], row) : (
                      <span className={col.className || 'text-sm text-gray-600'}>{row[col.key] ?? '—'}</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {pages > 1 && (
        <div className="px-4 py-3 border-t border-gray-100 flex items-center justify-between">
          <span className="text-xs text-gray-400">Page {page} of {pages}</span>
          <div className="flex gap-1">
            <button onClick={() => onPageChange(Math.max(1, page-1))} disabled={page===1}
                    className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30 transition-all">‹</button>
            {Array.from({ length: Math.min(5, pages) }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => onPageChange(p)}
                      className={`w-8 h-8 rounded-lg text-xs transition-all ${page===p ? 'bg-navy-900 text-white' : 'border border-gray-200 hover:border-navy-900'}`}>{p}</button>
            ))}
            <button onClick={() => onPageChange(Math.min(pages, page+1))} disabled={page===pages}
                    className="w-8 h-8 rounded-lg text-xs border border-gray-200 hover:border-navy-900 disabled:opacity-30 transition-all">›</button>
          </div>
        </div>
      )}
    </div>
  );
}
