import { withSeo } from "@/lib/cms/seo";
import Link from "next/link";
import Shell from "@/components/v2/Shell";
import { getFooterPage } from "@/lib/footer-pages";
import { BRAND_NAME, BRAND_ANCIEN, BRAND_DOMAINE } from "@/lib/brand";
import { siteV2Actif } from "@/lib/sitePreview";
import PageJuridique, { CarteJuridique } from "@/components/site/PageJuridique";

export const dynamic = "force-dynamic";
const metadataCode = {
  title: `Privacy Policy — ${BRAND_NAME}`,
  description: `How ${BRAND_NAME} collects, uses and protects personal data, including data received from LinkedIn.`,
  alternates: { canonical: "/privacy-policy" },
};

// English privacy policy (also the URL given to LinkedIn for the developer app). The French version, editable in the
// administration, stays the reference for French law; the data controller details are read from it so they never diverge.
const SECTIONS = [
  [`What ${BRAND_NAME} is`, `${BRAND_NAME} (https://${BRAND_DOMAINE}), previously named ${BRAND_ANCIEN}, is a web service that helps professionals and agencies write, review, schedule and publish LinkedIn content, and measure its results. Agencies can manage the LinkedIn pages of their own clients and send posts to these clients for approval.`],
  ["Information we collect", "Account data (email address, name, encrypted password); the writing profile you provide (business context, tone, preferences); the content you create (posts, campaigns, images, approval comments); usage data needed to apply plan limits; and data received from LinkedIn when you connect an account, as described below."],
  ["Data we receive from LinkedIn", "When you connect a LinkedIn profile or a LinkedIn Page with OAuth 2.0, we receive an access token and basic identification data (your name, profile identifier, and the Pages you administer). Depending on the permissions you grant, we also read your posts, their comments and reactions, and their performance statistics (such as impressions and engagement), and we publish content on your behalf only when you or your team ask us to. We never receive or store your LinkedIn password."],
  ["How we use LinkedIn data", "LinkedIn data is used only to provide the features you requested: publishing the posts you approve, showing the results of your posts, helping you answer comments, and producing performance reports for you or for the client whose page you manage. Comments written by LinkedIn members on your posts are displayed to you; the specific case of comments received on a Page is described in the next section. When you ask for a suggested reply, only the text of the comment (never the name of its author) is sent to our AI provider, solely to draft that reply. We do not sell LinkedIn data, we do not share it with advertisers or data brokers, we do not use it to build profiles of individuals, and we do not use it to train general-purpose AI models."],
  ["Comments received on your Page and the leads list", `When you connect a company Page, ${BRAND_NAME} reads the comments the Page receives so that we can alert you and show them in the application (notifications and the Leads screen). In line with LinkedIn's data storage requirements, the profile details of a commenter (name, job title) are kept for 24 hours at most, and the comment text for 48 hours at most; after that they are deleted automatically, together with the score computed from them. They are never exported, sold or shared with other customers. To score a lead, only the commenter's job title, company and comment text (never the name) are sent to our AI provider, solely to produce that score. When you ask for a draft outreach message, the commenter's first name is also sent, solely to write that message. Contacts that you type in yourself are not LinkedIn data and are kept until you delete them.`],
  ["Content you import (sources and “Second life of a content”)", `You can add sources to your account: links, notes, PDF and Word documents, articles, and content that you ask us to turn into a series of posts. They are stored in your account, analysed by our AI provider to extract facts and draft your posts, and deleted when you delete them or when the account is closed. They are not shared with other customers. You confirm that you have the right to use the content you import; when a content belongs to a third party, ${BRAND_NAME} rewords the ideas and places the source in the first comment of the post.`],
  ["Video and audio (“Second life of a content”)", `You can upload a video or an audio recording, or paste its transcript, to turn it into a series of posts. The file is sent to our server in pieces, the sound is extracted and sent to OpenAI to be transcribed, and the file is deleted as soon as the transcription is done, or if it fails: ${BRAND_NAME} never keeps the video or the audio. The transcript is kept for 24 hours at most, so that you can proofread it, and is erased as soon as it has been analysed, unless you choose to keep it in your editorial datalake. The time markers shown with each fact (for example “about 12:30”) help you find a passage in your recording; they are not sent to the AI that writes your posts. Before the analysis you confirm that the people who speak in the recording have agreed to be quoted, and whether the content is yours or belongs to someone else (in which case the ideas are reworded and the source is cited). Minutes of video and audio are counted in your plan.`],
  ["Connected AI assistants", `On the Pro and Agency plans you can connect an AI assistant (for example Claude, ChatGPT with Codex, Claude Code or Cursor) to your account, either by authorising it in a ${BRAND_NAME} window or with a personal key. At your request, the assistant can read your posts, your schedule, the performance figures that LinkedIn reports for your own posts (such as impressions and reactions) and the coach's advice, and, if you allowed it, create drafts and add sources. It cannot schedule or publish anything, and it never receives the names or the comments of the people who comment on your Page, your leads, your passwords or your LinkedIn tokens. What the assistant receives is then processed by its provider under its own terms; that provider is not our processor, you choose it. Agencies choose which account the assistant works on. We keep only the name of the assistant, the date of connection, the date of last use and the account concerned; keys and tokens are stored as irreversible fingerprints, never in clear. We send you an email at each new connection, and you can remove an assistant at any time in My profile, with immediate effect.`],
  ["Why we process data (legal bases)", "To perform our contract with you (provide the service); to meet legal and accounting obligations; and, for service improvement and security, on the basis of our legitimate interest."],
  ["Who we share data with", "Only service providers needed to run the service: Hetzner (hosting, Germany), Neon (database, EU), Anthropic (text generation), OpenAI (image generation, and transcription of voice dictation and of videos and audio recordings), Brevo (transactional emails), Stripe (payment of subscriptions), Umami (anonymous audience statistics on the public pages), Meta (publishing and statistics for Facebook and Instagram, only if you connect those accounts), remove.bg (background removal, only if you use that feature: the image is sent to that service), and LinkedIn itself through its official APIs. Content sent to AI providers is limited to what is needed to produce your posts. If you connect an AI assistant, its provider receives what you ask it to read, as described in the section on connected assistants."],
  ["Security", "Data is transmitted over HTTPS. LinkedIn access tokens are stored encrypted. Access to client workspaces is restricted to the people authorised by the account owner, and agency owners can limit which team members see which clients."],
  ["Retention and deletion", `We keep your data while your account is active and delete it within 30 days after the account is closed. LinkedIn access tokens expire automatically (about 60 days). You can delete the LinkedIn data we hold at any time from ${BRAND_NAME} (Connections, Delete my LinkedIn data): this disconnects LinkedIn and erases the tokens, post statistics, interaction history and tagged people. You can also revoke access from LinkedIn: Settings, Data privacy, Permitted services. Deleted data may remain in our backups for up to 14 days, until they are rotated. Server logs are limited in size and rotated. To request deletion of everything, write to the contact address below.`],
  ["Your rights", "If you are in the European Economic Area or the United Kingdom, you have the right to access, correct, delete and export your data, and to object to or restrict its processing. Contact us at the address below; we answer within one month. You may also lodge a complaint with your data protection authority (in France, the CNIL: cnil.fr)."],
  ["Cookies and audience measurement", `${BRAND_NAME} uses only strictly necessary cookies (for example the session cookie that keeps you signed in). We use no advertising cookies. On the public pages of the website (never inside the application) we measure audience with Umami, a cookie-free tool: it records page views and the country and device type of visitors, stores no IP address and no identifier that follows you from one site to another, and honours your browser's Do Not Track setting. These statistics are anonymous and are kept for at most 13 months.`],
  ["Children", "The service is intended for professionals and is not directed to anyone under 16."],
  ["Changes to this policy", "We may update this policy; the current version is always available at this address, and we will inform account holders of material changes."],
];

export default async function PrivacyPolicy() {
  const fr = await getFooterPage("confidentialite");
  const controller = fr?.sections?.[0]?.body;
  if (siteV2Actif()) {
    return (
      <PageJuridique courant="/privacy-policy" kicker="Legal" titre="Privacy Policy" lang="en" sousTitre={<p className="text-[15px] text-[#6B5A70] mt-3">Version française : <Link href="/confidentialite" className="font-semibold text-[#9E3157] underline">Politique de confidentialité</Link></p>}>
        {controller && (
          <CarteJuridique titre="Data controller and contact">
            {controller.split("\n").map((line, j) => <p key={j} className="text-[15px] leading-[1.7] text-[#4A3A50]">{line}</p>)}
          </CarteJuridique>
        )}
        {SECTIONS.map(([heading, body]) => (
          <CarteJuridique key={heading} titre={heading}>
            <p className="text-[15px] leading-[1.7] text-[#4A3A50]">{body}</p>
          </CarteJuridique>
        ))}
      </PageJuridique>
    );
  }
  return (
    <Shell>
      <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-8 pt-8 pb-24" lang="en">
        <div className={siteV2Actif() ? "" : "entete-centre"}>
<p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[#C2456F] mb-3">Legal</p>
        <h1 className="font-display text-[34px] sm:text-[48px] leading-[1.08] tracking-[-0.02em]">Privacy Policy</h1>
        <p className="text-[15px] text-[#6B5A70] mt-3">Version française : <Link href="/confidentialite" className="font-semibold text-[#9E3157] underline">Politique de confidentialité</Link></p>
</div>
        <section className="mt-10 flex flex-col gap-4">
          {controller && (
            <div className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
              <h2 className="font-semibold text-[17px] mb-2">Data controller and contact</h2>
              {controller.split("\n").map((line, j) => <p key={j} className="text-[15px] leading-relaxed text-[#4A3A50]">{line}</p>)}
            </div>
          )}
          {SECTIONS.map(([heading, body]) => (
            <div key={heading} className="bg-white border border-[#EFE4E0] rounded-3xl p-6">
              <h2 className="font-semibold text-[17px] mb-2">{heading}</h2>
              <p className="text-[15px] leading-relaxed text-[#4A3A50]">{body}</p>
            </div>
          ))}
        </section>
      </div>
    </Shell>
  );
}

export async function generateMetadata() {
  return withSeo("/privacy-policy", metadataCode);
}
