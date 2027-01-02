// One reusable table for every admin list.
export default function DataTable({ columns, rows, emptyMessage = 'Nothing here yet.', renderCell }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-ink-900/10 bg-white shadow-sm">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead>
          <tr className="border-b border-ink-900/10 bg-teal-50/60">
            {columns.map((c) => (
              <th key={c.key} scope="col" className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-ink-600">{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={columns.length} className="px-4 py-10 text-center text-ink-400">{emptyMessage}</td>
            </tr>
          ) : (
            rows.map((row, i) => (
              <tr key={row.id || i} className="border-b border-ink-900/5 last:border-0 hover:bg-teal-50/40">
                {columns.map((c) => (
                  <td key={c.key} className="px-4 py-3 align-middle text-ink-900">
                    {renderCell(row, c.key, c)}
                  </td>
                ))}
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  )
}
