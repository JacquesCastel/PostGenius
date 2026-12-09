import { NextResponse } from "next/server";
import { getEffectiveUserId as getUserId } from "@/lib/session";
import { getRemarks, addRemark, MAX_REMARKS } from "@/lib/remarks";
import { reconcileRemarks, remarkStatus } from "@/lib/remarkRules";

// Remarques de l'utilisateur pour ses futurs posts (liste visible, 10 maximum).

export async function GET(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });
  // `remarks` : les remarques actives (inchangé). `suspended` : celles qui contredisent un réglage structuré ; `migratable` : celles qui peuvent devenir un réglage.
  const status = await remarkStatus(userId).catch(() => ({ suspended: [], migratable: [] }));
  return NextResponse.json({ remarks: await getRemarks(userId), max: MAX_REMARKS, ...status });
}

export async function POST(req) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Non connecté." }, { status: 401 });

  const { text } = await req.json();
  const result = await addRemark(userId, text);
  if (result.error) {
    return NextResponse.json({ error: result.error, ...(result.code ? { code: result.code } : {}) }, { status: result.status });
  }
  // Réglage structuré en conflit ou déjà couvert : la remarque est mise de côté (visible, restaurable), pas appliquée.
  try {
    const rec = await reconcileRemarks(userId);
    const s = rec.suspended.find((x) => x.text === result.remark.text);
    if (s) return NextResponse.json({ error: `Remarque mise de côté : ${s.reason}.`, code: "suspended", reason: s.reason, decision: s.decision }, { status: 409 });
  } catch (e) { console.error("Réconciliation des remarques:", e); }
  return NextResponse.json({ remark: result.remark });
}
