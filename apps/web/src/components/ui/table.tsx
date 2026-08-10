import { ReactNode } from 'react';

export function Table({ headers, children }: { headers: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr className="bg-surface text-left text-xs font-semibold uppercase tracking-wide text-ink-500">
            {headers.map((h) => (
              <th key={h} scope="col" className="px-4 py-3">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
    </div>
  );
}

export function TableRow({ cells }: { cells: ReactNode[] }) {
  return (
    <tr>
      {cells.map((cell, i) => (
        <td key={i} className="px-4 py-3 align-top text-ink-900">
          {cell}
        </td>
      ))}
    </tr>
  );
}