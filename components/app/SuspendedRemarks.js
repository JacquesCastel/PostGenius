"use client";
// Remarques mises de côté parce qu'elles contredisent (ou répètent) un réglage de rédaction : visibles, avec le motif, restaurées
// automatiquement si le réglage change. Suppression définitive possible.
export default function SuspendedRemarks({ items, onDelete }) {
  if (!items?.length) return null;
  return (
    <div className="mt-3" data-testid="suspended-remarks">
      <p className="text-xs font-medium text-gray-500 mb-1.5">Remplacées par vos réglages ({items.length})</p>
      <ul className="space-y-1.5">
        {items.map((r) => (
          <li key={r.id} className="flex items-start justify-between gap-2 rounded-lg border border-dashed border-gray-200 px-3 py-2 text-sm text-gray-400" data-testid="suspended-remark">
            <span className="min-w-0 break-words">
              <span className="line-through">{r.text}</span>
              <span className="ml-2 inline-block text-[11px] bg-gray-100 text-gray-500 rounded-full px-2 py-0.5 no-underline" data-testid="suspended-reason">{r.reason}</span>
            </span>
            <button type="button" onClick={() => onDelete(r.id)} className="text-xs text-gray-300 hover:text-red-600 shrink-0" title="Supprimer définitivement cette remarque">Supprimer</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
