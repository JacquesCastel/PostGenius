import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8");

// Régression : le conseiller (« compagnon éditorial ») disparaissait après une connexion faite depuis la page, sans rechargement.
// La réponse « non » obtenue avant la connexion était gardée pour toute la durée de la page.
test("conseiller : la disponibilité est relue quand la session change (connexion, changement de compte, client observé)", () => {
  const adv = read("../components/EditorialAdvisor.js");
  assert.match(adv, /export function setAdvisorIdentity/);
  assert.match(adv, /if \(!identity\) \{ setOn\(false\); return; \}/, "aucune requête sans session");
  assert.match(adv, /if \(identity !== key\) return null/, "une réponse arrivée après un changement de session est écartée");
  assert.match(adv, /\.catch\(\(\) => null\)/, "un échec n'est pas mémorisé");
  assert.doesNotMatch(adv, /\.catch\(\(\) => \{ cachedEnabled = false; \}\)/, "plus de « non » définitif après une erreur");
  const page = read("../app/app/page.js");
  assert.match(page, /setAdvisorIdentity\(user\?\.id \? `\$\{user\.id\}:\$\{impersonating\?\.id \?\? ""\}` : null\)/);
  assert.match(page, /\[user\?\.id, impersonating\?\.id\]/);
});
