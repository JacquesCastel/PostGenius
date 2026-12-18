import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { articleEnMarkdown, adresseMarkdown } from "../lib/articleMarkdown.js";

const article = {
  slug: "chiffres-fideles",
  title: "Des chiffres fidèles",
  excerpt: "Un résumé.",
  content: "Texte avec un [lien interne](/produit/methode) et un [lien externe](https://exemple.fr/page).\r\n\r\n## Titre",
  publishedAt: new Date("2026-12-17T10:00:00Z"),
};

test("blog : la version Markdown reprend le titre, le résumé, la date, l'adresse d'origine et le corps", () => {
  const md = articleEnMarkdown(article, "https://vercea.app/");
  assert.match(md, /^# Des chiffres fidèles\n\n> Un résumé\.\n\n/);
  assert.match(md, /Publié le 17 décembre 2026 · Article d'origine : https:\/\/vercea\.app\/blog\/chiffres-fideles/);
  assert.match(md, /\n## Titre\n$/);
  assert.ok(!md.includes("\r"));
});

test("blog : les liens internes deviennent absolus, les liens externes ne changent pas", () => {
  const md = articleEnMarkdown(article, "https://vercea.app");
  assert.match(md, /\[lien interne\]\(https:\/\/vercea\.app\/produit\/methode\)/);
  assert.match(md, /\[lien externe\]\(https:\/\/exemple\.fr\/page\)/);
});

test("blog : sans résumé ni date, ces lignes sont omises", () => {
  const md = articleEnMarkdown({ ...article, excerpt: null, publishedAt: null }, "https://vercea.app");
  assert.ok(!md.includes("> "));
  assert.ok(!md.includes("Publié le"));
  assert.match(md, /^# Des chiffres fidèles\n\nArticle d'origine : /);
});

test("blog : l'adresse Markdown, la réécriture et la balise alternate sont en place", () => {
  assert.equal(adresseMarkdown("mon-article"), "/blog/mon-article.md");
  const conf = fs.readFileSync(new URL("../next.config.mjs", import.meta.url), "utf8");
  assert.match(conf, /source: "\/blog\/:slug\(\[a-z0-9-\]\+\)\\\\\.md", destination: "\/blog\/:slug\/md"/);
  const page = fs.readFileSync(new URL("../app/blog/[slug]/page.js", import.meta.url), "utf8");
  assert.match(page, /types: \{ "text\/markdown": adresseMarkdown\(a\.slug\) \}/);
  const route = fs.readFileSync(new URL("../app/blog/[slug]/md/route.js", import.meta.url), "utf8");
  assert.match(route, /text\/markdown; charset=utf-8/);
  assert.match(route, /!a\.published\) return new Response\([^)]*404/, "un brouillon n'est jamais servi");
  assert.match(route, /X-Robots-Tag": "noindex"/);
});
