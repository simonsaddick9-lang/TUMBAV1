# Project memory

## Product intent & audience

- Marketplace/classifieds app ("Tumba Shop") where **sellers** list products with photos and contact info, and **buyers** browse/visit product pages and reach out to sellers.
- Sellers manage listings through a listing form and have a public-facing seller dashboard.
- Admins have site-wide management capabilities: editing global support contact details, and deleting a user's products (bulk, per-user).
- Home page includes hero, hot-deals carousel, categories, and product grid sections.
- Production site is deployed at **https://tumbav-1.vercel.app/** (Vercel).

## Brand personality & voice

- Aesthetic goal: beautiful, production-grade UI; avoid generic templated looks.
- Assistant explanations are practical and feature-focused.

## Visual design & UX direction

- React + Vite + Tailwind CSS; Lucide React for icons; `@/` path alias for `src/` imports.
- Product page includes a photo gallery with arrows and dot indicators.
- Listing form shows uploaded photo thumbnails with remove actions; first photo becomes the cover image.
- Contact method rendered as a single contextual CTA button (call, WhatsApp, Instagram, or TikTok) depending on seller's preferred method.
- Seller dashboard shows seller name, contact info, Trusted Seller badge, listing counts (available/sold), and item grid.
- Password fields (sign-up and login) have an eye-icon toggle to reveal/hide the password.
- Sign-up password hint: "At least 6 characters — numbers are fine, like 200812 or 0788998899".
- Admin panel has a clearly labeled "Delete listings" action beside each user, with a confirmation dialog before bulk removal.
- Footer on every page shows support email/phone as tappable links (mailto/tel); empty values hidden with Tumba Shop name fallback.
- Admin-only support contact editor opens via a life-ring icon in the header; two-field form (email, phone) with Publish button; takes effect immediately.
- **Mobile responsiveness is a priority**. Applied fixes to reuse: constrain all major sections (header, hero, carousel, categories, product grid, footer) to viewport width; prevent horizontal overflow at document root; wrap long footer contact text on narrow phones; carousel locked to viewport width.

## Decisions, constraints & rationale

- Up to **5 photos** per listing (JPG, PNG, WebP; max 5 MB each); optional Image URL field remains as legacy alternative.
- First uploaded photo becomes cover image.
- Preferred contact method is an explicit listing field (phone call, WhatsApp, Instagram, TikTok) paired with number/profile link; falls back to seller's profile phone if absent.
- "Trusted Seller" badge exists; qualification criteria unspecified.
- Auth is **Supabase Auth**; 6-char minimum password enforced server-side only.
- Admin bulk delete removes the user's listings plus related reviews and featured deals, but **keeps the user account active**; implemented as a protected admin operation.
- Support email/phone stored as site-wide settings keys; DB policies allow admin-only writes, public reads.
- Admin-status check is an RPC requiring a grant to authenticated users (fixed after a permission error appeared in browser diagnostics); keep this grant in mind for admin features.
- Storage backend requires live sign-in + real file to fully verify uploads.
- **SEO setup added** for the Vercel domain: Google-friendly title/description, canonical URL, Open Graph + Twitter metadata, structured website data (JSON-LD), custom favicon, web app manifest, `robots.txt`, `sitemap.xml`. Replaced Vite placeholder icon and Bolt default social preview.
- Hashtags are not a Google ranking factor; advised user that titles, descriptions, page text, and regular listings matter more.
- Pending from user: Google Search Console HTML-tag verification code (user to send it back for insertion into the head).
- Advised GSC workflow: add URL-prefix property for the live domain → HTML-tag verification → submit `sitemap.xml` in Sitemaps → URL Inspection + "Request indexing" on the homepage; indexing may take days.

## Open questions & assumptions

- Real photo-upload-to-storage path unverified in-browser (needs live auth + real file).
- Mobile responsive fixes not yet confirmed by user on a live phone.
- "Trusted Seller" qualification criteria unspecified.
- Seller dashboard route/search discoverability beyond "View all items from this seller" not detailed.
- Assumption: Supabase is configured for auth, db, and file storage.
- Whether user will relax Supabase's password policy (below 6 chars) is unresolved; app cannot do this.
- GSC verification code not yet provided by user; site not yet verified or indexed.