import { dayKey, monthKey } from "./aiPricing.js";

// Plafonds de dépense IA (pur : aucun accès base ni réseau ; le branchement est dans lib/aiLedger.js).
//  - Plafond GLOBAL quotidien, tous fournisseurs et traitements confondus (jobs automatiques compris) : AI_DAILY_BUDGET_EUR, 20 € par défaut (provisoire).
//    0 désactive explicitement le plafond.
//  - Plafond mensuel PAR AGENCE : AGENCY_AI_MONTHLY_BUDGET_EUR (défaut général) ou valeur propre à l'agence ; inactif tant qu'aucune valeur n'est fixée.
//    Son activation est obligatoire avant l'ouverture commerciale (critère Go/No-Go) ; les valeurs seront déterminées plus tard.
// Les appels simultanés sont comptés : chaque appel en cours RÉSERVE son pire cas (estimation prudente) avant de partir ; la réservation est
// remplacée par le coût réel à la réponse. Les nouvelles tentatives sont des appels comme les autres : elles consomment du budget.
export const ALERT_THRESHOLDS = [50, 80, 100];

export function budgetConfig(env = process.env) {
  const day = Number(env.AI_DAILY_BUDGET_EUR);
  const agency = Number(env.AGENCY_AI_MONTHLY_BUDGET_EUR);
  return {
    dailyEur: env.AI_DAILY_BUDGET_EUR === undefined || env.AI_DAILY_BUDGET_EUR === "" || !Number.isFinite(day) || day < 0 ? 20 : day,
    agencyMonthlyEur: Number.isFinite(agency) && agency > 0 ? agency : 0,
  };
}

// État d'un compteur : dépensé (coût réel), réservé (appels en cours)
export class Counter {
  constructor(seedUsd = 0) { this.spent = seedUsd; this.reserved = 0; }
  headroom(capUsd) { return capUsd - this.spent - this.reserved; }
}

// Pourcentages franchis en passant de `beforeUsd` à `afterUsd` pour un plafond donné (50, 80, 100)
export function crossedThresholds(beforeUsd, afterUsd, capUsd) {
  if (!(capUsd > 0)) return [];
  const pct = (v) => (v / capUsd) * 100;
  return ALERT_THRESHOLDS.filter((t) => pct(beforeUsd) < t && pct(afterUsd) >= t);
}

export class AiBudget {
  constructor({ capUsd = 0, agencyCapUsd = () => 0 } = {}) {
    this.capUsd = capUsd; // plafond global quotidien en dollars (0 = pas de plafond)
    this.agencyCapUsd = agencyCapUsd; // (agencyId) → plafond mensuel en dollars (0 = pas de plafond)
    this.days = new Map(); // jour → Counter
    this.agencies = new Map(); // `${agencyId}:${mois}` → Counter
  }
  day(key = dayKey()) { if (!this.days.has(key)) this.days.set(key, new Counter()); return this.days.get(key); }
  agency(id, key = monthKey()) { const k = `${id}:${key}`; if (!this.agencies.has(k)) this.agencies.set(k, new Counter()); return this.agencies.get(k); }
  seedDay(key, usd) { this.day(key).spent = usd; }
  seedAgency(id, key, usd) { this.agency(id, key).spent = usd; }

  // Tente de réserver `estimateUsd` : { ok: true, token } ou { ok: false, scope: "global" | "agence", ... }
  reserve(estimateUsd, { agencyId = null, now = new Date() } = {}) {
    const d = this.day(dayKey(now));
    if (this.capUsd > 0 && d.headroom(this.capUsd) < estimateUsd) {
      return { ok: false, scope: "global", spentUsd: d.spent, capUsd: this.capUsd };
    }
    let a = null;
    if (agencyId) {
      const cap = this.agencyCapUsd(agencyId);
      a = this.agency(agencyId, monthKey(now));
      if (cap > 0 && a.headroom(cap) < estimateUsd) return { ok: false, scope: "agence", spentUsd: a.spent, capUsd: cap, agencyId };
    }
    d.reserved += estimateUsd;
    if (a) a.reserved += estimateUsd;
    return { ok: true, token: { estimateUsd, agencyId, day: dayKey(now), month: monthKey(now) } };
  }

  // Remplace la réservation par le coût réel. Renvoie les seuils journaliers franchis ([50, 80, 100]).
  settle(token, actualUsd) {
    if (!token) return [];
    const d = this.day(token.day);
    const before = d.spent;
    d.reserved = Math.max(0, d.reserved - token.estimateUsd);
    d.spent += actualUsd;
    if (token.agencyId) {
      const a = this.agency(token.agencyId, token.month);
      a.reserved = Math.max(0, a.reserved - token.estimateUsd);
      a.spent += actualUsd;
    }
    return crossedThresholds(before, d.spent, this.capUsd);
  }

  // Appel sans réservation préalable (coût connu après coup, p. ex. hors plafond) : comptabilise seulement.
  record(actualUsd, { agencyId = null, now = new Date() } = {}) {
    const d = this.day(dayKey(now));
    const before = d.spent;
    d.spent += actualUsd;
    if (agencyId) this.agency(agencyId, monthKey(now)).spent += actualUsd;
    return crossedThresholds(before, d.spent, this.capUsd);
  }
}
