// Alerte « nouveaux commentaires » du profil personnel (lib/linkedin/profileCommentAlert.js) : base, e-mails et notifications simulés.
// Lancer : node --test scripts/profile-comment-alert.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

const SRC = fs.readFileSync(new URL("../lib/linkedin/profileCommentAlert.js", import.meta.url), "utf8");

async function run({ user = { id: "u1", name: "Jacques", email: "j@x.fr", agencyId: null, emailOptOut: false, disabled: false }, prev = { comments: 10 }, comments = 13 }) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "pca-"));
  const f = path.join(tmp, "alert.mjs");
  const log = { mails: [], own: [], push: [] };
  globalThis.__T = {
    prisma: { user: { findUnique: async () => user }, statSnapshot: { findFirst: async () => prev } },
    sendOnce: async (u, key, mail) => { log.mails.push({ key, mail }); return true; },
    profileCommentsMail: (a) => ({ kind: "commentaires-profil", ...a }),
    notifyOwn: async (id, n) => { log.own.push(n); return true; },
    sendPushToUser: async (id, p) => { log.push.push(p); },
  };
  fs.writeFileSync(f, SRC
    .replace('import { prisma } from "../db";', "const { prisma, sendOnce, profileCommentsMail, notifyOwn, sendPushToUser } = globalThis.__T;")
    .replace(/import \{ sendOnce \}[^\n]*\n|import \{ profileCommentsMail \}[^\n]*\n|import \{ notifyOwn \}[^\n]*\n|import \{ sendPushToUser \}[^\n]*\n/g, ""));
  const { alertProfileComments } = await import(pathToFileURL(f).href);
  const res = await alertProfileComments("u1", { day: "2026-12-26", comments });
  return { res, log };
}

test("trois commentaires de plus : boîte de réception, notification et un e-mail daté du jour", async () => {
  const { res, log } = await run({});
  assert.equal(res.added, 3);
  assert.equal(log.mails.length, 1);
  assert.equal(log.mails[0].key, "profile_comments:2026-12-26");
  assert.equal(log.mails[0].mail.added, 3);
  assert.equal(log.own.length, 1);
  assert.match(log.own[0].title, /3 nouveaux commentaires/);
  assert.equal(log.push.length, 1);
});

test("un seul commentaire de plus : singulier", async () => {
  const { log } = await run({ comments: 11 });
  assert.match(log.own[0].title, /^1 nouveau commentaire /);
});

test("aucune hausse, ou baisse : rien n'est envoyé", async () => {
  for (const comments of [10, 7]) {
    const { res, log } = await run({ comments });
    assert.equal(res.skipped, "no-new");
    assert.equal(log.mails.length + log.own.length + log.push.length, 0);
  }
});

test("premier relevé : pas d'alerte sur l'historique", async () => {
  const { res, log } = await run({ prev: null });
  assert.equal(res.skipped, "first-snapshot");
  assert.equal(log.mails.length + log.own.length, 0);
});

test("compte d'agence ou désactivé : aucune alerte", async () => {
  for (const user of [{ id: "u1", agencyId: "a1", emailOptOut: false, disabled: false }, { id: "u1", agencyId: null, emailOptOut: false, disabled: true }]) {
    const { res, log } = await run({ user });
    assert.equal(res.skipped, "not-eligible");
    assert.equal(log.mails.length + log.own.length, 0);
  }
});

test("e-mails coupés : la boîte de réception et la notification restent, pas l'e-mail", async () => {
  const { log } = await run({ user: { id: "u1", name: "J", email: "j@x.fr", agencyId: null, emailOptOut: true, disabled: false } });
  assert.equal(log.mails.length, 0);
  assert.equal(log.own.length, 1);
});

test("total illisible : rien", async () => {
  const { res } = await run({ comments: NaN });
  assert.equal(res.skipped, "no-total");
});
