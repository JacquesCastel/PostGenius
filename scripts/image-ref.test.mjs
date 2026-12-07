import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { cleanImageRef } from "../lib/imageRef.js";

test("référence d'image : absente, vide, valide", () => {
  assert.equal(cleanImageRef(undefined), undefined);
  assert.equal(cleanImageRef(null), null);
  assert.equal(cleanImageRef(""), null);
  assert.equal(cleanImageRef("/api/images/0123456789abcdef.png"), "/api/images/0123456789abcdef.png");
});

test("référence d'image : valeurs refusées", () => {
  for (const v of ["https://exemple.com/a.png", "javascript:alert(1)", "/api/images/../../etc/passwd", "/api/images/0123456789abcdef.png?x=1", "/api/images/XYZ.png", "data:image/png;base64,AAAA", 42, {}, ["/api/images/0123456789abcdef.png"]]) {
    assert.equal(cleanImageRef(v), false, String(v));
  }
});

test("les routes de brouillons passent par cleanImageRef", () => {
  for (const f of ["app/api/drafts/route.js", "app/api/drafts/[id]/route.js"]) {
    const src = fs.readFileSync(new URL("../" + f, import.meta.url), "utf8");
    assert.match(src, /cleanImageRef\(imageUrl\)/, f);
    assert.doesNotMatch(src, /imageUrl: imageUrl \|\| null/, f);
    assert.doesNotMatch(src, /\{ imageUrl \}\)/, f);
  }
});
