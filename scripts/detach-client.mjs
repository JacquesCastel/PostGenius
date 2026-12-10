// Transforme un compte CLIENT GÉRÉ d'une agence en compte autonome (offre Pro), avec une vraie adresse de connexion.
// À blanc par défaut : rien n'est écrit sans --apply.
//
//   node --env-file=.env scripts/detach-client.mjs --client <id> --email <nouvelle adresse>            (aperçu)
//   node --env-file=.env scripts/detach-client.mjs --client <id> --email <nouvelle adresse> --apply    (écrit)
//
// Options :
//   --plan <essentiel|pro|agence>   offre du compte autonome (défaut : pro)
//   --drop-person-token             efface le profil LinkedIn personnel enregistré (voir l'avertissement affiché : sur un compte client,
//                                   c'est souvent le profil de la personne de l'agence qui a branché la page, pas celui du client)
//
// Ce que fait le script (une seule transaction) :
//   - remplace l'adresse technique @managed.postgenius.internal par l'adresse donnée (doit être libre) ;
//   - retire le rattachement à l'agence (User.agencyId) et les affectations d'équipe (ClientAccess) ;
//   - pose l'offre choisie ; marque l'adresse comme vérifiée ;
//   - pose un mot de passe aléatoire inutilisable : la personne définit le sien avec « Mot de passe oublié » sur l'adresse donnée.
// Ce qu'il ne touche pas : posts, brouillons, profil de rédaction, connexion de la page LinkedIn, jetons (sauf --drop-person-token),
// l'agence et ses autres membres. Aucun jeton ni mot de passe n'est affiché.
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const arg = (n) => { const i = process.argv.indexOf(`--${n}`); return i > -1 ? process.argv[i + 1] : null; };
const flag = (n) => process.argv.includes(`--${n}`);
const die = (m) => { console.error(`✗ ${m}`); process.exit(1); };

const clientId = arg("client");
const email = arg("email")?.trim().toLowerCase();
const plan = arg("plan") || "pro";
const apply = flag("apply");
const dropPerson = flag("drop-person-token");

if (!clientId || !email) die("Usage : --client <id> --email <adresse> [--plan pro] [--drop-person-token] [--apply]");
if (!["essentiel", "pro", "agence"].includes(plan)) die("--plan : essentiel, pro ou agence");
if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.endsWith("@managed.postgenius.internal")) die("Adresse e-mail invalide.");

const client = await prisma.user.findUnique({
  where: { id: clientId },
  select: {
    id: true, email: true, name: true, companyName: true, plan: true, agencyId: true, onboardedAt: true,
    linkedin: { select: { personToken: true, personName: true, orgToken: true, orgName: true, orgAccounts: true } },
  },
});
if (!client) die("Compte introuvable.");
if (!client.agencyId) die("Ce compte n'est rattaché à aucune agence : rien à détacher.");
if (!client.email.endsWith("@managed.postgenius.internal")) die(`Ce compte a déjà une vraie adresse (${client.email}) : script prévu pour un client géré à adresse technique.`);
if (await prisma.user.findUnique({ where: { email }, select: { id: true } })) die(`L'adresse ${email} est déjà utilisée par un autre compte.`);

const access = await prisma.clientAccess.count({ where: { clientId } });
const li = client.linkedin;
console.log(`\nCompte        : ${client.companyName || client.name} (${client.id})`);
console.log(`Adresse       : ${client.email}  →  ${email}`);
console.log(`Offre         : ${client.plan}  →  ${plan}`);
console.log(`Agence        : ${client.agencyId}  →  aucune`);
console.log(`Affectations  : ${access} ligne(s) ClientAccess supprimée(s)`);
if (li) {
  console.log(`LinkedIn      : page ${li.orgToken ? "connectée" : "non connectée"}${li.orgName ? ` (${li.orgName})` : ""}; profil personnel ${li.personToken ? `connecté (${li.personName || "nom inconnu"})` : "non connecté"}`);
  if (li.personToken && !dropPerson) {
    console.log("⚠ Un profil personnel est enregistré. Sorti de l'agence, ce compte pourra publier avec ce profil. S'il s'agit du profil de la personne");
    console.log("  de l'agence qui a branché la page, relancer avec --drop-person-token (la page entreprise reste connectée).");
  }
  if (li.personToken && dropPerson) console.log("→ profil personnel LinkedIn effacé (--drop-person-token)");
} else {
  console.log("LinkedIn      : aucune connexion enregistrée");
}

if (!apply) { console.log("\nAperçu seulement. Relancer avec --apply pour écrire.\n"); await prisma.$disconnect(); process.exit(0); }

const password = await bcrypt.hash(crypto.randomBytes(32).toString("base64url"), 12);
await prisma.$transaction([
  prisma.clientAccess.deleteMany({ where: { clientId } }),
  prisma.user.update({
    where: { id: clientId },
    data: {
      email, password, plan, planUpdatedAt: new Date(), agencyId: null,
      emailVerifiedAt: new Date(), emailVerificationRequired: false,
      onboardedAt: client.onboardedAt || new Date(),
    },
  }),
  ...(dropPerson && li?.personToken
    ? [prisma.linkedInAccount.update({ where: { userId: clientId }, data: { personToken: null, personSub: null, personName: null, personPicture: null, personPictureAt: null, personExpiresAt: null, personScope: null } })]
    : []),
]);
console.log(`\n✅ Fait. ${email} peut maintenant définir son mot de passe via « Mot de passe oublié » sur la page de connexion.\n`);
await prisma.$disconnect();
