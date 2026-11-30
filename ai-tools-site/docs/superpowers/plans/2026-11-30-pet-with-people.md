# Pet With People Implementation Plan

Goal: A single pet studio with portraits first, 115 looks, independent drawing and frames, and explicit paid regeneration.
Architecture: Retain Next.js routes and existing portrait lifecycle. Each new batch has an independent signed gallery identity; a server-side wallet authorizes additional batches without replacing old purchases.
Tech Stack: Next.js 16, React 19, Supabase, Creem.

- [ ] Replace localized home with branded landing page, 24 curated looks, How it works, three service entries; preserve directory under /tools.
- [ ] Unify studio and gallery navigation, titles, and branding.
- [ ] Add atomic wallet and batch authorization, Creem batch checkout and verified settlement; preserve old gallery identities for recovery.
- [ ] Add authenticated admin provisioning with 9999 credits and private password output.
- [ ] Pass purchased images into drawing/frame tools, provide frame PDF via print.
- [ ] Run regression tests, TypeScript, lint, production build and browser checks. Do not invoke paid AI in verification.

Review focus: anonymous quota exhaustion; parallel batch creation; replayed payments; existing purchased images; failed or cancelled checkout. Backend changes must fail closed. User authorized recommended design and delegated details on 2026-11-30.

User correction: payments use Creem, deployment stays on Vercel, custom domain purchase on Cloudflare later.
