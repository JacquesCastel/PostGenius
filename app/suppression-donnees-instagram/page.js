import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const dynamic = "force-dynamic";
export const metadata = { title: "Suppression de vos données Instagram — Vercéa", alternates: { canonical: "/suppression-donnees-instagram" } };

// Page publique indiquée à Meta (« Data Deletion Instructions URL ») : comment faire effacer les données Instagram conservées par Vercéa.
export default async function SuppressionDonneesInstagram({ searchParams }) {
  const code = String((await searchParams)?.code ?? "").replace(/[^a-f0-9]/gi, "").slice(0, 32);
  return (
    <div className="bg-gradient-to-b from-rose-50/60 via-white to-white text-[#1b2a4a] min-h-screen flex flex-col">
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-6 py-14 flex-1 w-full">
        <h1 className="text-3xl font-bold mb-6">Suppression de vos données Instagram</h1>
        {code && (
          <div className="mb-8 rounded-xl border border-green-200 bg-green-50 p-4 text-sm" data-testid="ig-deletion-confirmation">
            Votre demande de suppression a été reçue de la part d&apos;Instagram et traitée dès sa réception. Code de confirmation : <strong>{code}</strong>.
          </div>
        )}
        <p className="mb-4">Lorsque vous connectez Instagram, Vercéa conserve : le jeton d&apos;accès (chiffré), l&apos;identifiant, le nom d&apos;utilisateur, le nom affiché et la photo du compte, l&apos;identifiant des publications faites depuis Vercéa et leurs mesures (portée, affichages, mentions « j&apos;aime », commentaires, partages, enregistrements). Vercéa ne reçoit jamais votre mot de passe Instagram.</p>
        <h2 className="text-xl font-semibold mt-8 mb-3">Supprimer vos données vous-même</h2>
        <ol className="list-decimal pl-6 space-y-2 mb-6">
          <li>Connectez-vous à Vercéa, puis ouvrez <strong>Connexions</strong>.</li>
          <li>Dans la ligne Instagram, choisissez <strong>Supprimer mes données Instagram</strong>.</li>
          <li>Confirmez : la connexion et les données listées ci-dessus sont effacées immédiatement et définitivement.</li>
        </ol>
        <h2 className="text-xl font-semibold mt-8 mb-3">Depuis Instagram</h2>
        <p className="mb-4">Si vous retirez Vercéa de vos applications dans les réglages d&apos;Instagram, la connexion est supprimée à la réception de la notification d&apos;Instagram. Une demande de suppression de données envoyée par Instagram est traitée de la même façon, sans délai.</p>
        <h2 className="text-xl font-semibold mt-8 mb-3">Par e-mail</h2>
        <p className="mb-4">Vous pouvez aussi écrire à <a className="underline" href="mailto:contact@vercea.app">contact@vercea.app</a> en indiquant le nom d&apos;utilisateur du compte Instagram concerné. Nous répondons sous 30 jours au plus tard.</p>
        <p className="text-sm text-gray-500 mt-8">Les textes de vos posts restent dans votre compte Vercéa : ce sont vos contenus. La suppression de votre compte Vercéa efface le reste de vos données, comme indiqué dans la <a className="underline" href="/confidentialite">politique de confidentialité</a>.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
