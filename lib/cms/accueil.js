// Textes par défaut de la page d'accueil (HomeV3). Ils reproduisent mot pour mot la page d'avant l'administration des textes ; ce que
// l'administration enregistre (« Textes du site ») se fusionne dessus (lib/cms/texts.js). Les liens, les cibles de test et les textes qui
// dépendent du mode (bêta ou essai) restent dans components/home/HomeV3.js.
import { BRAND_NAME } from "../brand.js";
import { entrepriseEnVente } from "../plans.js";

// Achat en ligne de l'offre Entreprise ouvert (ENTREPRISE_EN_VENTE=1) : l'univers Entreprise affiche son offre tarifée ; sinon, il reste présenté sans prix.
const ENT = entrepriseEnVente();

export const ACCUEIL_DEFAULTS = {
  hero: {
    kicker: "L'intelligence de communiquer",
    titre: "Votre matière vaut mieux que vos posts LinkedIn.",
    intro: `${BRAND_NAME} transforme vos documents, notes et dictées en posts LinkedIn, et signale les chiffres absents de vos sources.`,
    intro1: "Vos connaissances, vos expertises, vos expériences et vos convictions sont autant de raisons de prendre la parole.",
    intro2: `${BRAND_NAME} vous aide à révéler leur potentiel éditorial, à trouver les sujets qui font sens et à construire des prises de parole qui vous ressemblent.`,
    aside: "Votre environnement de travail pour penser, concevoir et piloter votre communication éditoriale.",
    boutonPrincipal: `Découvrir ${BRAND_NAME}`,
    boutonSecondaire: "Voir une démonstration",
  },
  constat: {
    kicker: "Le constat",
    titre: "Ce que vous savez est partout, sauf là où vous en avez besoin.",
    paragraphes: [
      "Des études, des retours d'expérience, des notes de réunion, des documents de travail, des convictions forgées au fil des missions : la matière existe.",
      "Elle reste dispersée entre les dossiers, les échanges et les mémoires, et l'on prend rarement le temps de la mobiliser au moment de prendre la parole.",
    ],
  },
  capital: {
    kicker: "Le capital éditorial",
    definition: "L'ensemble des connaissances, expertises, expériences, convictions, documents et ressources qu'un professionnel peut mobiliser dans sa communication.",
    phrase: "Bien communiquer commence par bien comprendre.",
    cadre: [
      ["La communication", "est le métier."],
      ["L'intelligence", "est l'outil."],
      ["La connaissance", "est la matière première."],
      ["La pertinence", "est la valeur recherchée."],
    ],
  },
  benefices: {
    kicker: `Ce que ${BRAND_NAME} vous apporte`,
    titre: "Ne cherchez plus seulement quoi publier. Découvrez ce que vous avez à dire.",
    items: [
      [
        "Trouvez l'inspiration dans ce que vous savez.",
        "Faites émerger des sujets et des angles à partir de vos connaissances et de vos expériences.",
      ],
      [
        "Affirmez votre singularité.",
        "Construisez des prises de parole nourries de votre regard, de votre identité et de vos convictions.",
      ],
      [
        "Capitalisez dans la durée.",
        "Enrichissez progressivement la connaissance qui nourrit votre communication.",
      ],
      [
        "Donnez de la continuité à vos prises de parole.",
        "Organisez vos sujets, vos campagnes et vos publications autour de votre ligne éditoriale.",
      ],
    ],
  },
  univers: {
    kicker: "Pour qui",
    titre: "Trois univers professionnels, un même point de départ : ce que vous savez.",
    items: [
      {
        public: "Consultants, indépendants, experts et professionnels",
        concept: "Le capital intellectuel",
        accroche: "Votre expertise mérite d'être entendue.",
        texte: "Mobiliser ses connaissances, ses convictions et son expérience pour développer des prises de parole singulières.",
        lien: "Découvrir le parcours Expert",
      },
      {
        public: "Agences de communication et professionnels qui accompagnent plusieurs clients",
        concept: "Le capital éditorial client",
        accroche: "Faites de votre connaissance client le socle de chaque prise de parole.",
        texte: "Capitaliser sur ce que l'agence sait de ses clients, préserver leur singularité et structurer leur production éditoriale.",
        lien: "Découvrir l'univers Agence",
      },
      {
        public: "Directions de la communication et organisations",
        concept: "Le capital de connaissances de l'organisation",
        accroche: "Faites parler les savoir-faire de votre organisation.",
        texte: ENT
          ? "Une équipe, ses pages et son circuit de validation : préparez, validez et publiez ensemble, avec des rôles, la double authentification et un journal d'activité."
          : "Valoriser les expertises et les connaissances internes dans les prises de parole de l'organisation.",
        lien: "Découvrir l'offre Entreprise",
      },
    ],
    note: "Expert, Agence et Entreprise sont des univers professionnels, pas des abonnements : les offres sont détaillées sur la page des",
  },
  fonctionnement: {
    kicker: `Comment ${BRAND_NAME} travaille`,
    titre: "Vous gardez la main, de la connaissance à la publication.",
    etapes: [
      [
        "Vous rassemblez",
        "Documents, liens, notes, ou quelques minutes de dictée : ce que vous savez entre dans votre base de connaissances. L'enregistrement d'une dictée n'est pas conservé, seul le texte que vous gardez l'est.",
      ],
      [
        `${BRAND_NAME} propose`,
        "À partir de votre profil et de vos sources, le copilote suggère des sujets et des angles, et rédige vos prises de parole à partir de ce que vous avez déposé. Pour les accompagner, il peut générer une image, préparer un carrousel publié en document PDF, ou écrire le script et le plan de tournage d'une vidéo.",
      ],
      [
        "Vous orientez",
        "Votre identité, vos mots à privilégier ou à éviter, vos consignes et vos publications passées guident la rédaction. Vous retouchez, vous décidez de ce qui est retenu.",
      ],
      [
        "Vous contrôlez",
        `${BRAND_NAME} compare les chiffres de vos contenus aux informations fournies et signale les écarts détectés pour faciliter votre relecture. La validation avant envoi est disponible selon les offres. Rien ne remplace votre relecture.`,
      ],
    ],
    lien: "Voir le détail, étape par étape →",
  },
  singularite: {
    kicker: "Singularité et continuité",
    titre: "Des prises de parole qui vous ressemblent, d'une fois sur l'autre.",
    paragraphes: [
      "Vos mots à privilégier ou à éviter, vos publications passées et vos consignes guident la rédaction : le texte part de vous, pas d'un modèle générique.",
      "Ce que vous corrigez compte. Quand le copilote repère une habitude dans vos retouches, il vous la propose comme consigne, que vous validez ou non.",
    ],
    controlesKicker: "Des contrôles à chaque prise de parole",
    controles: [
      "Le contrôle compare les chiffres du texte aux informations fournies et signale les écarts détectés. Il ne prouve pas qu'un chiffre est juste : il vous désigne ce qu'il faut regarder.",
      "Le contrôle de forme note l'accroche, la longueur, l'aération et l'appel à l'action selon des règles fixes. Ce n'est pas une prévision de vues.",
    ],
    controlesLien: "Voir les critères →",
  },
  faq: {
    kicker: "Questions fréquentes",
    titre: "Ce que l'on nous demande avant de commencer.",
    questions: [
      [
        `À qui s'adresse ${BRAND_NAME} ?`,
        ENT
          ? "Aux experts et consultants qui veulent donner une expression à leur expérience, aux agences de communication qui accompagnent plusieurs clients, et aux organisations qui veulent faire parler leurs savoir-faire en équipe, avec validation avant publication."
          : "Aux experts et consultants qui veulent donner une expression à leur expérience, aux agences de communication qui accompagnent plusieurs clients, et aux organisations qui souhaitent faire parler leurs savoir-faire.",
      ],
      [
        "Quelles connaissances puis-je mobiliser ?",
        "Des documents, des liens, des notes, ou quelques minutes de dictée. Rien n'est retenu sans votre accord, et l'enregistrement d'une dictée n'est pas conservé : seul le texte que vous gardez l'est.",
      ],
      [
        "Comment ma singularité est-elle préservée ?",
        "Votre profil de rédaction, vos mots à privilégier ou à éviter, vos consignes et vos publications passées guident chaque texte. Quand le copilote repère une habitude dans vos retouches, il vous la propose comme consigne : vous la validez ou non.",
      ],
      [
        "Quelles fonctions sont disponibles aujourd'hui ?",
        "La base de connaissances, le profil de rédaction, des recommandations de sujets avec leur angle et leur justification, la rédaction, deux contrôles (chiffres à vérifier et contrôle de forme), le calendrier, la programmation et le suivi. D'autres fonctions, comme la relecture indépendante, sont encore en test auprès de comptes sélectionnés.",
      ],
      [
        "Mes publications partent-elles sans que je les relise ?",
        "Avec les offres Pro et Agence, la validation avant publication est disponible et activée par défaut. Si vous désactivez cette validation, ou si vous activez vous-même le pilote automatique ou la publication autonome du copilote, des publications peuvent être programmées sans relecture préalable. La publication autonome n'est jamais proposée aux comptes clients d'une agence.",
      ],
      [
        "Quelles offres, et combien ça coûte ?",
        ENT
          ? "Quatre offres, Essentiel, Pro, Agence et Entreprise, détaillées avec leurs prix sur la page des tarifs. Expert, Agence et Entreprise décrivent des usages, pas des abonnements."
          : "Trois offres, Essentiel, Pro et Agence, détaillées avec leurs prix sur la page des tarifs. Expert, Agence et Entreprise décrivent des usages, pas des abonnements.",
      ],
    ],
  },
  conversion: {
    titre: "Et si nous commencions par ce que vous savez ?",
  },
};

// Listes dont l'administration peut ajouter ou retirer des éléments (les autres gardent leur nombre : la mise en page en dépend)
export const ACCUEIL_FLEXIBLE = ["constat.paragraphes", "singularite.paragraphes", "singularite.controles", "faq.questions"];

// Intitulés de l'écran d'administration (clé → libellé) ; une clé absente s'affiche telle quelle
export const ACCUEIL_LABELS = {
  hero: "Haut de page",
  "hero.kicker": "Petit titre", "hero.titre": "Titre principal", "hero.intro": "Introduction (sous le titre)", "hero.intro1": "Introduction (ancien 1er paragraphe, plus affiché)", "hero.intro2": "Introduction (ancien 2e paragraphe, plus affiché)", "hero.aside": "Phrase à côté des boutons", "hero.boutonPrincipal": "Bouton principal", "hero.boutonSecondaire": "Bouton secondaire",
  constat: "Le constat", "constat.kicker": "Petit titre", "constat.titre": "Titre", "constat.paragraphes": "Paragraphes",
  capital: "Le capital éditorial", "capital.kicker": "Petit titre", "capital.definition": "Définition", "capital.phrase": "Phrase en italique", "capital.cadre": "Les quatre lignes (sujet / suite)",
  benefices: "Ce que Vercéa apporte", "benefices.kicker": "Petit titre", "benefices.titre": "Titre", "benefices.items": "Les quatre bénéfices (titre / texte)",
  univers: "Pour qui (Expert, Agence, Entreprise)", "univers.kicker": "Petit titre", "univers.titre": "Titre", "univers.items": "Les trois univers", "univers.note": "Note sous les univers (le lien « tarifs » suit ce texte)",
  fonctionnement: "Comment ça travaille", "fonctionnement.kicker": "Petit titre", "fonctionnement.titre": "Titre", "fonctionnement.etapes": "Les quatre temps (nom / texte)", "fonctionnement.lien": "Lien vers le détail",
  singularite: "Singularité et contrôles", "singularite.kicker": "Petit titre", "singularite.titre": "Titre", "singularite.paragraphes": "Paragraphes", "singularite.controlesKicker": "Petit titre des contrôles", "singularite.controles": "Paragraphes des contrôles (le lien suit le dernier)", "singularite.controlesLien": "Texte du lien vers les critères",
  faq: "Questions fréquentes", "faq.kicker": "Petit titre", "faq.titre": "Titre", "faq.questions": "Questions et réponses",
  conversion: "Bandeau final", "conversion.titre": "Titre",
};
