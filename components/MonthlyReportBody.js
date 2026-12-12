// Corps du rapport mensuel d'un client d'agence : partagé entre la fenêtre de l'agence et la page de partage (/rapport/…).
const pct = (n) => (n == null ? "—" : `${(n * 100).toFixed(1)} %`);

// Variation face au mois précédent : discrète, sans couleur « rouge » pour une baisse (un rapport client n'est pas une alerte)
function Delta({ c, points }) {
  if (c == null) return null;
  const up = c > 0;
  if (Math.abs(c) < 0.005) return <span className="text-[10px] text-gray-400">stable</span>;
  return <span className={`text-[10px] font-semibold ${up ? "text-emerald-600" : "text-gray-500"}`}>{up ? "▲" : "▼"} {points != null ? `${Math.abs(points).toFixed(1).replace(".", ",")} pt` : `${Math.abs(Math.round(c * 100))} %`}</span>;
}

export default function MonthlyReportBody({ report, primary = "#1b2a4a", accent = "#ff5a5f" }) {
  const ins = report.insights;
  const cmp = ins?.comparison;
  const deltas = { "Posts publiés": cmp?.postsPublished?.change, Impressions: cmp?.totalImpressions?.change, "Engagement moyen": cmp?.avgEngagementRate?.change };
  return (
    <div className="space-y-5">
      {report.networks?.length > 0 && <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide -mb-2">LinkedIn</p>}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Posts publiés", value: report.postsPublished },
          { label: "Impressions", value: report.totalImpressions.toLocaleString("fr-FR") },
          { label: "Engagement moyen", value: pct(report.avgEngagementRate) },
          { label: "Validés par le client", value: report.clientApproved ?? 0 },
          { label: "Recos suivies", value: `${report.recommendations.followed}/${report.recommendations.proposed || 0}` },
        ].map((k) => (
          <div key={k.label} className="bg-gray-50 rounded-xl p-3">
            <p className="text-lg font-bold" style={{ color: primary }}>{k.value}</p>
            <p className="text-[11px] text-gray-400">{k.label}</p>
            {cmp?.hasPrevious && deltas[k.label] !== undefined && <Delta c={deltas[k.label]} points={k.label === "Engagement moyen" ? cmp.avgEngagementRate.diffPoints : null} />}
          </div>
        ))}
      </div>

      {ins?.headlines?.length > 0 && (
        <div data-testid="report-headlines" className="rounded-xl border border-gray-100 p-3" style={{ borderLeft: `4px solid ${accent}` }}>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-1.5">Ce mois-ci en bref</p>
          <ul className="text-sm text-gray-700 space-y-1 list-disc pl-4">
            {ins.headlines.map((h) => <li key={h}>{h}</li>)}
          </ul>
        </div>
      )}

      {report.networks?.length > 0 && (
        <div data-testid="report-networks">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Autres réseaux</p>
          <div className="grid sm:grid-cols-2 gap-3">
            {report.networks.map((n) => (
              <div key={n.network} className="border border-gray-100 rounded-xl p-3" data-testid={`report-network-${n.network}`}>
                <p className="text-sm font-semibold" style={{ color: primary }}>{n.label}</p>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[["Posts", n.posts, null], ["Touchées", n.withStats ? n.reach.toLocaleString("fr-FR") : "—", n.reachChange], ["Interactions", n.withStats ? n.engagements.toLocaleString("fr-FR") : "—", n.engagementsChange]].map(([label, value, c]) => (
                    <div key={label}>
                      <p className="text-base font-bold" style={{ color: primary }}>{value}</p>
                      <p className="text-[11px] text-gray-400">{label}</p>
                      {c != null && <Delta c={c} />}
                    </div>
                  ))}
                </div>
                {n.formats?.length > 1 && (
                  <table className="w-full text-xs mt-3" data-testid={`report-formats-${n.network}`}>
                    <thead><tr className="text-gray-400 text-left"><th className="font-normal pb-1">Format</th><th className="font-normal pb-1 text-right">Posts</th><th className="font-normal pb-1 text-right">Touchées</th><th className="font-normal pb-1 text-right">Interactions</th></tr></thead>
                    <tbody>
                      {n.formats.map((f) => (
                        <tr key={f.format} className="border-t border-gray-100">
                          <td className="py-1">{f.label}</td>
                          <td className="py-1 text-right">{f.posts}</td>
                          <td className="py-1 text-right">{f.withStats ? f.reach.toLocaleString("fr-FR") : "—"}</td>
                          <td className="py-1 text-right">{f.withStats ? f.engagements.toLocaleString("fr-FR") : "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
                {n.top && <p className="text-xs text-gray-400 mt-2 line-clamp-2">Meilleur post : « {n.top.excerpt} » ({n.top.engagements.toLocaleString("fr-FR")} interactions)</p>}
                {!n.withStats && <p className="text-[11px] text-gray-300 mt-2">Mesures à venir (relevées quelques heures après la publication).</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      {ins?.pillars?.length >= 2 && (
        <div data-testid="report-pillars">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Engagement par type de contenu</p>
          <div className="space-y-1.5">
            {ins.pillars.map((p) => (
              <div key={p.name} className="flex items-center gap-3 text-xs">
                <span className="w-32 sm:w-40 truncate text-gray-600">{p.name}</span>
                <div className="flex-1 h-2 rounded-full bg-gray-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.max(4, Math.round((p.rate / ins.pillars[0].rate) * 100))}%`, backgroundColor: accent }} /></div>
                <span className="w-24 text-right text-gray-400 shrink-0">{pct(p.rate)} · {p.posts} post{p.posts > 1 ? "s" : ""}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {report.topPosts.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">Meilleurs posts</p>
          <div className="space-y-2">
            {report.topPosts.map((p) => (
              <div key={p.id} className="border border-gray-100 rounded-xl p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-medium text-gray-700 truncate">{p.theme}</p>
                  <span className="text-xs font-semibold shrink-0" style={{ color: accent }}>{pct(p.engagementRate)}</span>
                </div>
                <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">{p.excerpt}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
          Tous les posts publiés ce mois ({report.posts.length})
        </p>
        {report.posts.length === 0 ? (
          <p className="text-xs text-gray-300">Aucun post publié sur ce mois.</p>
        ) : (
          <div className="space-y-1.5 max-h-64 overflow-y-auto print:max-h-none print:overflow-visible">
            {report.posts.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-3 text-xs border-b border-gray-50 py-1.5">
                <span className="text-gray-400 shrink-0">
                  {new Date(p.publishedAt).toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" })}
                </span>
                <span className="text-gray-600 truncate flex-1">{p.theme}</span>
                <span className="text-gray-400 shrink-0">
                  {p.impressions != null ? `${pct(p.engagementRate)} · ${p.impressions.toLocaleString("fr-FR")} imp.` : "stats à venir"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {report.postsPublished > report.postsWithStats && (
        <p className="text-[11px] text-gray-300">
          {report.postsPublished - report.postsWithStats} post(s) sans statistiques pour l&apos;instant (mesurées à J+1 et J+7 après publication).
        </p>
      )}
    </div>
  );
}
