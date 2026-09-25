# MVP validation record

## Visual verification

The homepage was reviewed on desktop at 1280 × 720 and on mobile at 390 × 844. Both layouts preserve the central conversion path: introductory promise, guide discovery, workflow preview, Pro proposition, team-interest form and the new News entry point. The mobile navigation condenses into a menu button, cards stack to one column, and all form controls remain readable and reachable.

## Accessibility baseline

The public page was checked for a basic semantic and keyboard-accessible baseline. Page extraction confirms every navigation element and call to action is exposed as a button, each team lead field has an associated visible label, and the newsletter uses an email input. Required fields use browser validation, while API validation returns user-facing toast feedback. Keyboard navigation was checked from the beginning of the page; the first Tab reaches the home-brand button. Browser inspection confirmed the focused button receives a solid 3 px purple outline with a 3 px offset. The newsletter form was also checked with an invalid address; it is required and native validation correctly blocks submission without inserting test data.

## Functional verification

The project passed `pnpm test` with nine tests, covering logout, public content listing and lookup, team-lead capture, editorial create/update/archive behavior and administrative dashboard context. It also passed `pnpm check` with no TypeScript errors. The content table for News, guides and workflows was created successfully.

## Design review adjustments

The visual review confirmed a coherent dark-plum, warm off-white and lime system. The implementation already reinforces the product idea with workflow steps, an explicit final artifact and reusable-template cues. The MVP deliberately keeps its initial content and Pro offer as a validation surface; detailed guide pages, payment and public workflow submission are documented as follow-on work.

## Editorial flow verification

The initial editorial News item, **“Como vamos usar as News do Tutoriais de IA”**, was created with published status and validated on the public `/news` listing and `/content/como-vamos-usar-as-news-do-tutoriais-de-ia` detail route. Both views were reviewed on desktop and mobile. The detail page includes explicit routes back to the public guide and workflow sections, demonstrating the intended path from an update to practical learning resources. The administrative interface itself is protected by authenticated administrator access; the owner account receives the administrator role through the existing application authentication flow.

## Workflow Hub integration

The `/workflows` library was verified against the imported collection, with 200 published workflows distributed across 10 professional categories. The first visual capture revealed that returning the full body, prompt and skill for every card delayed rendering; the public listing was optimized to retrieve only card metadata, while the detail route continues to retrieve the complete operational package. A direct browser review of a workflow confirmed the expected user controls: return to the library, complete instructions, prompt copy action, skill download and supporting QA guidance. The importer was then corrected to remove authoring frontmatter from the public body and re-ran against the full collection.

The reimported workflow **“Transformar reunião em plano de projeto”** was reviewed after the correction. Its public page now begins with the workflow instructions, without raw frontmatter, and retains the detailed six-step flow plus the operational prompt and skill controls.

## Oficina Solar visual verification

The public routes were migrated from the dark-plum and lavender system to the Oficina Solar direction: warm paper background, graphite ink, clay action, petrol information and citrus highlights. Desktop review confirmed that the Home page preserves its conversion hierarchy while the workflow preview, Pro panel, form, News rail and footer now use the new semantic roles. The Workflow Hub initially displays skeleton cards while its content query runs; a subsequent browser inspection confirmed all 200 published workflows render after the query completes. The News loading state, missing-preview state and 404 page were also reviewed in the new palette. The global keyboard focus ring now uses the accessible blue focus token rather than purple.

The editorial surface was also migrated. The authenticated desktop review confirmed the sidebar, dashboard metrics, editorial list and primary actions use graphite, petrol, citrus and clay consistently; its responsive header and navigation remained legible in the mobile viewport. The shared tool and tag selectors now use the same focus token and differentiated selected states. Automated regression coverage now scans the public pages, shared editorial selectors and `/admin` source for legacy purple accents. The current suite passed with 40 tests, and TypeScript completed without errors.

## Rich editor foundation

The simple body textarea was replaced by a structured Tiptap document editor. It now supports section headings, inline formatting, links, highlights, ordered and unordered lists, checklists, quotes, code blocks, dividers, text alignment, undo/redo, images by URL or managed upload, and YouTube embeds. The document is saved in a dedicated rich-content column while the pre-existing plain-text body remains a compatibility fallback for the imported library.

The public renderer and local preview accept only the known document nodes; URLs are validated before links, images or YouTube iframes are rendered, and arbitrary HTML is not executed. The editor surface exposes an accessible multiline textbox role and named toolbar actions. Automated coverage includes document migration from legacy text, plain-text fallback, safe URL filtering, preview compatibility, administrative creation/update flows, a complete rich-document journey from serialized draft to public rendering, and protected media upload validation.

## Advanced editor and scheduled publishing

The advanced editor was verified with 14 test files and 60 tests, followed by a TypeScript check without errors. Its administrative screen journey now creates structured content, inserts a table, creates a multi-image gallery, exercises the alternative “move block up” control, switches to scheduled publication, supplies a future timestamp, and asserts the serialized rich document and scheduling payload. Unit coverage verifies top-level block reordering. The scheduler tests cover valid future scheduling, idempotent publication, content not yet due, and cleanup of completed or orphaned jobs.

An authenticated Preview session was used to review the real editor controls, table command, gallery dialog, visual toolbar, responsive editor surface and content entry. The test drafts were discarded before saving, leaving the editorial library unchanged at 203 items, 202 published items and zero scheduled items. The remaining production-only validation is to create a real short-lived scheduled item and let the live Heartbeat trigger execute at the chosen time; the code path is already covered deterministically in integration tests, but that production timing observation has not been simulated with editorial content.

## Pre-launch SaaS validation — 2026-09-25

The consolidated pre-launch package passed strict TypeScript checking and the production build. The Vitest suite completed with **93 test files and 330 tests passing**, while 6 files and 8 tests remained explicitly skipped. Vite generated the client bundle in 7.82 seconds, and esbuild generated both `dist/_core/index.js` and `dist/cron.js`. A production-mode smoke test started the compiled server through the configured entrypoint, received `200` from `/health/live`, and served the compiled client HTML.

Playwright executed five Chromium journeys in 10.7 seconds. They cover the priority of the **Entrar** action and the canonical `/login` route, open account creation and password confirmation, the absence of redirects for removed route aliases, the `en-US` fallback for an unsupported locale, and the Stripe Checkout return page without client-side entitlement grants.

The same package removed global content and administration routers, deleted orphaned public screens, and consolidated browser URLs under `/:accountSlug/:publicationSlug`. Account closure coverage verifies exact-slug confirmation, owner-only authorization, a 30-day recovery period, Stripe cancellation before purge, and preservation of data for retry when the provider fails. Stripe, Resend and external alert receivers still require local or homologation credentials for provider-level validation; the automated result does not represent a production deployment or live financial transaction.
