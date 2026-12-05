# Annexe A — Inventaire technique généré depuis le code

_Généré automatiquement le 2026-12-05 à partir de `app/api/**/route.js`. La colonne « Garde » est détectée par motifs (session, administrateur, agence, jeton public, signature…) : c'est un point de départ pour la revue, pas une preuve de sécurité._

**235 routes API** dans **58 domaines**.

## A.1 Routes API par domaine

### /api/admin (29)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/admin/advisor` | GET,PUT | admin |
| `/api/admin/articles` | GET,POST | admin |
| `/api/admin/articles/[id]` | PATCH,DELETE | admin |
| `/api/admin/contact` | GET | admin |
| `/api/admin/contact/[id]` | PATCH,DELETE | admin |
| `/api/admin/emails` | GET | admin |
| `/api/admin/emails/automation` | GET | admin |
| `/api/admin/emails/log` | GET | admin |
| `/api/admin/emails/reports-preview` | GET | admin |
| `/api/admin/emails/run` | POST | admin |
| `/api/admin/emails/send` | POST | admin |
| `/api/admin/emails/test` | POST | admin |
| `/api/admin/footer-pages/[key]` | GET,PUT | admin |
| `/api/admin/funnel` | GET | admin |
| `/api/admin/health` | GET | admin |
| `/api/admin/invitations` | GET,POST | admin |
| `/api/admin/invitations/[id]` | PATCH,DELETE | admin |
| `/api/admin/overview` | GET | admin |
| `/api/admin/plans` | GET,PUT | admin |
| `/api/admin/site-content` | GET,PUT | admin |
| `/api/admin/stripe` | GET | admin |
| `/api/admin/tech/actions` | POST | admin |
| `/api/admin/tech/extra` | GET | admin |
| `/api/admin/tech/links` | GET | admin |
| `/api/admin/tech/overview` | GET | admin |
| `/api/admin/tech/site` | GET | admin |
| `/api/admin/users/[id]` | PATCH,DELETE | admin |
| `/api/admin/users/[id]/quota` | GET,PUT | admin |
| `/api/admin/users/[id]/view-as` | POST | admin |

### /api/advisor (5)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/advisor/brief` | POST | AUCUNE |
| `/api/advisor/rewrite` | POST | AUCUNE |
| `/api/advisor/rewrite-all` | POST | AUCUNE |
| `/api/advisor/status` | GET | user |
| `/api/advisor/verify` | POST | AUCUNE |

### /api/agency (17)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/agency/access` | GET,PUT | agency |
| `/api/agency/clients` | GET,POST | agency |
| `/api/agency/clients/[id]` | DELETE,PATCH | agency |
| `/api/agency/clients/[id]/approval` | GET,POST | agency |
| `/api/agency/clients/[id]/quota` | GET,PUT | agency |
| `/api/agency/clients/[id]/report` | GET | agency |
| `/api/agency/clients/[id]/report-link` | GET,POST | agency |
| `/api/agency/dashboard` | GET | agency |
| `/api/agency/followup` | GET | agency |
| `/api/agency/impersonate` | POST,DELETE | user,agency |
| `/api/agency/notifications` | GET,POST | agency |
| `/api/agency/planning` | GET | agency |
| `/api/agency/posts/[id]` | PATCH | agency |
| `/api/agency/queue` | GET | agency |
| `/api/agency/team` | GET,POST | agency |
| `/api/agency/team/invites/[id]` | DELETE,POST | agency |
| `/api/agency/team/members/[id]` | DELETE | agency |

### /api/analytics-config (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/analytics-config` | GET | AUCUNE |

### /api/api-keys (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/api-keys` | GET,POST | user,api-key |
| `/api/api-keys/[id]` | DELETE | user,api-key |

### /api/approve (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/approve/[token]` | GET | token |
| `/api/approve/[token]/[draftId]` | POST | AUCUNE |

### /api/auth (6)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/auth/forgot-password` | POST | AUCUNE |
| `/api/auth/login` | POST | admin |
| `/api/auth/logout` | POST | AUCUNE |
| `/api/auth/me` | GET | user,admin |
| `/api/auth/register` | POST | AUCUNE |
| `/api/auth/reset-password` | POST | AUCUNE |

### /api/billing (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/billing/usage` | GET | user |

### /api/brand-kit (3)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/brand-kit` | GET,POST | user |
| `/api/brand-kit/background` | POST,DELETE | user |
| `/api/brand-kit/logo` | POST | user |

### /api/campaign (5)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/campaign/brief` | POST | user |
| `/api/campaign/outline` | POST | user |
| `/api/campaign/plan` | POST | user |
| `/api/campaign/questions` | POST | user |
| `/api/campaign/sample` | POST | user |

### /api/campaigns (9)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/campaigns` | GET,POST | user |
| `/api/campaigns/[id]` | PATCH,DELETE | user |
| `/api/campaigns/[id]/plan` | GET,POST | user |
| `/api/campaigns/[id]/plan/[itemId]` | PATCH,DELETE | user |
| `/api/campaigns/[id]/plan/[itemId]/generate` | POST | user |
| `/api/campaigns/[id]/plan/[itemId]/text` | PUT | user |
| `/api/campaigns/[id]/plan/[itemId]/validate` | POST | user |
| `/api/campaigns/drafts` | POST | user |
| `/api/campaigns/drafts/[id]` | PUT | user |

### /api/chat (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/chat` | POST | AUCUNE |

### /api/competitors (3)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/competitors` | GET,POST | user |
| `/api/competitors/[id]` | PATCH,DELETE | user |
| `/api/competitors/[id]/entries` | PUT,DELETE | user |

### /api/consignes (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/consignes` | POST | user |

### /api/contact (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/contact` | POST | AUCUNE |

### /api/contexts (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/contexts` | GET,POST | user |
| `/api/contexts/[id]` | PATCH,DELETE | user |

### /api/cron (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/cron/publish-due` | GET | cron,api-key |

### /api/datalake (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/datalake/language` | GET,POST | user |
| `/api/datalake/language/elements/[id]` | DELETE | user |
| `/api/datalake/language/proposals/[id]` | POST | user |
| `/api/datalake/posts` | GET | user |

### /api/drafts (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/drafts` | GET,POST | user |
| `/api/drafts/[id]` | PATCH,DELETE | user |
| `/api/drafts/[id]/networks` | GET,PUT,DELETE | user |
| `/api/drafts/[id]/networks/publish` | POST | user |

### /api/editorial (8)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/editorial/cadence-suggestion` | GET | user |
| `/api/editorial/chat` | GET,POST,DELETE | user |
| `/api/editorial/pillars` | GET,POST,PUT | user |
| `/api/editorial/recommendations` | GET | user |
| `/api/editorial/recommendations/[id]` | PATCH | user |
| `/api/editorial/recommendations/[id]/restore` | POST | user |
| `/api/editorial/stats` | GET | user |
| `/api/editorial/watch` | GET | user |

### /api/email (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/email/unsubscribe` | — | AUCUNE |
| `/api/email/unsubscribe-client` | — | AUCUNE |

### /api/events (6)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/events` | GET,POST | user |
| `/api/events/[id]` | PATCH,DELETE | user |
| `/api/events/[id]/generate` | POST | user |
| `/api/events/[id]/linkedin` | POST,PATCH,DELETE | user,api-key |
| `/api/events/[id]/photo` | POST | user |
| `/api/events/analyze` | POST | user |

### /api/facebook (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/facebook/auth` | GET | oauth |
| `/api/facebook/callback` | GET | oauth |
| `/api/facebook/logout` | POST | user |
| `/api/facebook/me` | GET | user |

### /api/figures (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/figures` | POST | user |

### /api/generate (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/generate` | POST | user,api-key |
| `/api/generate/context` | POST | user |
| `/api/generate/explain` | POST | user |
| `/api/generate/source` | POST | user |

### /api/health (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/health` | GET | AUCUNE |

### /api/image (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/image/carousel-pdf` | POST | user |
| `/api/image/generate` | POST | user |
| `/api/image/template` | POST | user |
| `/api/image/upload` | POST | user |

### /api/images (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/images/[file]` | GET | AUCUNE |
| `/api/images/backgrounds/[file]` | GET | AUCUNE |
| `/api/images/logos/[file]` | GET | AUCUNE |
| `/api/images/media/[file]` | GET | AUCUNE |

### /api/instagram (6)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/instagram/auth` | GET | oauth |
| `/api/instagram/callback` | GET | oauth |
| `/api/instagram/deauthorize` | POST | AUCUNE |
| `/api/instagram/logout` | POST | user |
| `/api/instagram/me` | GET | user |
| `/api/instagram/publish` | POST | user |

### /api/invitations (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/invitations/[token]` | GET | token |

### /api/knowledge (10)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/knowledge` | GET,POST | user |
| `/api/knowledge/[id]` | PATCH,DELETE | user |
| `/api/knowledge/[id]/reanalyze` | POST | user |
| `/api/knowledge/engine` | GET | user |
| `/api/knowledge/engine/brief` | POST,PATCH | user |
| `/api/knowledge/engine/chat` | POST | user |
| `/api/knowledge/engine/remember` | POST | user |
| `/api/knowledge/ideas` | POST | user |
| `/api/knowledge/suggest` | GET | user |
| `/api/knowledge/upload` | POST | user |

### /api/leads (5)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/leads` | GET,POST | user |
| `/api/leads/[id]` | PATCH,DELETE | user |
| `/api/leads/[id]/approach` | POST | user |
| `/api/leads/icp` | PUT | user |
| `/api/leads/score` | POST | user |

### /api/linkedin (21)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/linkedin/auth` | GET | oauth |
| `/api/linkedin/auth-member` | GET | oauth |
| `/api/linkedin/auth-org` | GET | oauth |
| `/api/linkedin/auth-stats` | GET | oauth |
| `/api/linkedin/callback` | GET | api-key,oauth |
| `/api/linkedin/callback-org` | GET | api-key,oauth |
| `/api/linkedin/callback-stats` | GET | oauth |
| `/api/linkedin/comments` | GET,POST | user,api-key |
| `/api/linkedin/comments/suggest` | POST | user |
| `/api/linkedin/delete-data` | POST | user |
| `/api/linkedin/engage` | GET,POST | user |
| `/api/linkedin/interactions` | GET | user |
| `/api/linkedin/logout` | POST | user |
| `/api/linkedin/me` | GET | user,api-key |
| `/api/linkedin/mentions` | GET,POST | user,api-key |
| `/api/linkedin/mentions/[id]` | DELETE | user |
| `/api/linkedin/organizations` | GET | user,api-key |
| `/api/linkedin/publish` | POST | user |
| `/api/linkedin/social-summary` | GET | user |
| `/api/linkedin/stats` | GET | user,api-key |
| `/api/linkedin/stats-personal` | GET | user |

### /api/mcp (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/mcp` | POST,GET,DELETE | api-key,oauth |

### /api/media (5)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/media` | GET,POST | user |
| `/api/media/[id]` | DELETE,PATCH | user |
| `/api/media/[id]/remove-bg` | POST | user |
| `/api/media/[id]/transform` | POST | user |
| `/api/media/generate` | POST | user |

### /api/moments (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/moments` | GET,POST | user |
| `/api/moments/[id]` | PATCH,DELETE | user |

### /api/networks (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/networks/adapt` | POST | user |

### /api/notifications (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/notifications` | GET,POST | user |

### /api/oauth (5)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/oauth/authorize` | GET,POST | user,oauth |
| `/api/oauth/grants` | GET | user,oauth |
| `/api/oauth/grants/[id]` | DELETE | user,oauth |
| `/api/oauth/register` | POST | oauth |
| `/api/oauth/token` | POST | oauth |

### /api/profile (6)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/profile` | GET,PUT | user |
| `/api/profile/analyze` | POST | user |
| `/api/profile/companion` | POST | user |
| `/api/profile/import-posts` | POST,DELETE | user |
| `/api/profile/import-posts/analyze` | POST | user |
| `/api/profile/progress` | GET | user |

### /api/push (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/push/subscribe` | POST | user |

### /api/rapport (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/rapport/[token]` | GET | token |

### /api/remarks (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/remarks` | GET,POST | user |
| `/api/remarks/[id]` | DELETE | user |
| `/api/remarks/suggestions` | GET | user |
| `/api/remarks/suggestions/[id]` | POST | user |

### /api/repurpose (7)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/repurpose/analyze` | POST | user |
| `/api/repurpose/generate` | POST | user |
| `/api/repurpose/media` | GET,POST | AUCUNE |
| `/api/repurpose/media/[id]` | GET,DELETE | AUCUNE |
| `/api/repurpose/media/[id]/chunk` | POST | AUCUNE |
| `/api/repurpose/media/[id]/start` | POST | AUCUNE |
| `/api/repurpose/schedule` | POST | user |

### /api/score (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/score` | POST | user |
| `/api/score/rewrite` | POST | user |

### /api/site (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/site/visit` | POST | user |

### /api/slide-templates (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/slide-templates` | GET | user |
| `/api/slide-templates/[kind]` | PUT,DELETE | user |

### /api/snippets (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/snippets` | GET,POST | user |
| `/api/snippets/[id]` | PATCH,DELETE | user |

### /api/sources (2)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/sources` | GET,POST,DELETE | user |
| `/api/sources/suggest` | POST | user |

### /api/stats (3)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/stats/coach` | GET | user |
| `/api/stats/dashboard` | GET | user |
| `/api/stats/insights` | GET | user |

### /api/status (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/status` | GET | AUCUNE |

### /api/stripe (4)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/stripe/checkout` | POST | user |
| `/api/stripe/portal` | POST | user |
| `/api/stripe/schedule` | DELETE,POST | user |
| `/api/stripe/webhook` | POST | stripe-sig |

### /api/team-invitations (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/team-invitations/[token]` | GET | token |

### /api/themes (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/themes` | GET | user |

### /api/transcribe (3)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/transcribe` | GET,POST | user |
| `/api/transcribe/clean` | POST | user |
| `/api/transcribe/interview` | POST | user |

### /api/usage (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/usage` | GET | user |

### /api/veille (1)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/veille` | GET | user |

### /api/videos (3)

| Route | Méthodes | Garde détectée |
|---|---|---|
| `/api/videos` | POST | user |
| `/api/videos/[file]` | PUT,GET | user |
| `/api/videos/[file]/complete` | POST | user |

## A.2 Pages

30 pages : `/`, `/a-propos`, `/agences`, `/app`, `/beta`, `/blog`, `/blog/[slug]`, `/cgu`, `/comment-ca-marche`, `/confidentialite`, `/contact`, `/demo-editoriale`, `/fonctionnalites`, `/legal`, `/mentions-legales`, `/motion`, `/oauth/authorize`, `/preuves`, `/preuves/test-e4`, `/privacy`, `/privacy-policy`, `/produit`, `/produit/methode`, `/produit/verification`, `/rapport/[token]`, `/reset-password`, `/scoring`, `/securite`, `/tarifs`, `/valider/[token]`

## A.3 Modèles de données (61)

`SiteContent`, `ContactMessage`, `Article`, `User`, `Agency`, `Lead`, `AgencyNotification`, `ClientAccess`, `ApprovalLink`, `ReportLink`, `AgencyInvite`, `AgencyMember`, `BrandKit`, `SlideTemplate`, `MediaAsset`, `LinkedInAccount`, `InstagramAccount`, `PasswordResetToken`, `LifecycleEmail`, `UsageEvent`, `ContentSource`, `Campaign`, `Draft`, `StatSnapshot`, `PostPerformance`, `Event`, `PushSubscription`, `EditorialPillar`, `EditorialRecommendation`, `PostRemark`, `RemarkSuggestion`, `InteractionLog`, `Invitation`, `CopilotMessage`, `StylePost`, `Context`, `Moment`, `KnowledgeSource`, `KnowledgeSourceLink`, `LanguageElement`, `LanguageProposal`, `CampaignPost`, `Snippet`, `SavedMention`, `PlanConfig`, `EmailLog`, `DatalakeBrief`, `ApiKey`, `OAuthClient`, `OAuthGrant`, `OAuthCode`, `OAuthToken`, `MediaJob`, `AdminAction`, `ActivityEvent`, `SiteVisit`, `Competitor`, `CompetitorEntry`, `UserNotification`, `FacebookAccount`, `NetworkPost`

## A.4 Variables d'environnement lues par le code (93)

`ADMIN_EMAILS`, `ANTHROPIC_API_KEY`, `ANTHROPIC_CHAT_MODEL`, `ANTHROPIC_MODEL`, `APP_URL`, `AUDIT_TEST_DATABASE_URL`, `AUTH_SECRET`, `CONTACT_EMAIL`, `CRON_SECRET`, `DATABASE_URL`, `DEMO_EDITORIALE_DB_OK`, `DEMO_EDITORIALE_DIR`, `DEMO_EDITORIALE_FIXTURE`, `DEMO_EDITORIALE_OUT`, `DISABLE_LOCAL_SCHEDULER`, `DISK_ALERT_PERCENT`, `E4_BLOG_FINAL`, `E4_C_DB_OK`, `EDITORIAL_BRIEF_MODEL`, `EDITORIAL_DEBUG`, `EDITORIAL_ENGINE`, `EDITORIAL_VERIFIER_MODEL`, `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_REDIRECT_URI`, `IMAGE_DIR`, `INSTAGRAM_APP_ID`, `INSTAGRAM_APP_SECRET`, `INSTAGRAM_REDIRECT_URI`, `LINKEDIN_API_BASE`, `LINKEDIN_CLIENT_ID`, `LINKEDIN_CLIENT_SECRET`, `LINKEDIN_MEMBER_SCOPES`, `LINKEDIN_ORG_CLIENT_ID`, `LINKEDIN_ORG_CLIENT_SECRET`, `LINKEDIN_ORG_REDIRECT_URI`, `LINKEDIN_ORG_SCOPES`, `LINKEDIN_PEOPLE_SEARCH`, `LINKEDIN_REDIRECT_URI`, `LINKEDIN_SCOPES`, `LINKEDIN_STATS_CLIENT_ID`, `LINKEDIN_STATS_CLIENT_SECRET`, `LINKEDIN_STATS_REDIRECT_URI`, `LINKEDIN_STATS_SCOPES`, `LINKEDIN_VERSION`, `MCP_RATE_LIMIT`, `MEDIA_CHUNK_LIMIT`, `MEDIA_CONCURRENCY`, `MEDIA_MAX_MB`, `MEDIA_MAX_MINUTES`, `MEDIA_TMP_DIR`, `MEDIA_UPLOAD_LIMIT`, `NEON_API_KEY`, `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `NEXT_RUNTIME`, `NODE_ENV`, `OAUTH_REGISTER_LIMIT`, `OAUTH_TOKEN_LIMIT`, `OPENAI_API_BASE`, `OPENAI_API_KEY`, `OPENAI_IMAGE_MODELS`, `OPENAI_TRANSCRIBE_MODEL`, `PATH`, `REMOVE_BG_API_KEY`, `REPURPOSE_ANALYZE_LIMIT`, `REPURPOSE_GENERATE_LIMIT`, `SITE_LEGAL`, `SITE_STATS_ALLOW_HEADLESS`, `SITE_STATS_DISABLED`, `SMTP_FROM`, `SMTP_HOST`, `SMTP_PASS`, `SMTP_PORT`, `SMTP_USER`, `STRIPE_API_HOST`, `STRIPE_API_PORT`, `STRIPE_API_PROTOCOL`, `STRIPE_LEGACY_PRICES`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_ENDPOINT_ID`, `STRIPE_WEBHOOK_SECRET`, `TECH_ACTION_LIMIT`, `TECH_PW_LIMIT`, `TEST_ACCOUNT_PASSWORD`, `TOKEN_ENCRYPTION_KEY`, `UMAMI_DISABLED`, `UMAMI_SCRIPT_URL`, `UMAMI_WEBSITE_ID`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`, `VIDEO_DIR`, `YOUTUBE_OEMBED_BASE`, `YOUTUBE_THUMB_BASE`
