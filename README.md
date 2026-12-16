# Dalia Khan, DDS - Portfolio Website

Professional portfolio website for Dr. Dalia Khan, a graduate of NYU Dental School, working as an associate dentist in Bayonne, New Jersey.

## Technology Stack

- **Framework**: Next.js 14+ (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **Deployment**: Cloudflare Pages

## Getting Started

### Prerequisites

- Node.js 18.0.0 or higher
- npm or yarn

### Installation

1. Install dependencies:
```bash
npm install
```

2. Run the development server:
```bash
npm run dev
```

3. Open [http://localhost:3000](http://localhost:3000) in your browser.

### Build for Production

```bash
npm run build
```

The static files will be generated in the `out` directory, ready for deployment.

`npm run build` needs the site's public address, because the sitemap, `robots.txt` and each page's canonical link use full URLs:

```bash
NEXT_PUBLIC_SITE_URL=https://www.yourdomain.com npm run build
```

Without it, a production build stops with an error rather than publish a sitemap that points at the wrong address. Set the same variable in the Cloudflare build settings. `npm run dev` and the tests don't need it.

## Search engines

- Each page sets its own title, description and canonical URL with `pageMeta()` from `lib/site.ts`. The layout adds " | Dalia Khan, DDS" to every title.
- `app/sitemap.ts` builds `/sitemap.xml`. `app/robots.ts` builds `/robots.txt`, which points to the sitemap.
- The Gallery and Testimonials pages stay out of the menu and the sitemap, and are marked `noindex`, until they have content (for Testimonials, a quote or the Google reviews link).
- If Cloudflare's **managed robots.txt** is on (dashboard → your domain → Security → Settings, or AI Crawl Control), Cloudflare adds its own lines to the site's `robots.txt`. Turn it off if you want only the site's own file served. Then submit `https://<your domain>/sitemap.xml` in Google Search Console.

## Testimonials

Only real patient reviews go in `testimonials` in `lib/data.ts`, each with where it came from (`source`) and the patient's written permission to publish it kept on file. New Jersey's dental advertising rules (N.J.A.C. 13:30-6.2) treat invented or unattributable testimonials as misleading. 
The Testimonials page also has a "Hear it from other people" button linking to the practice's Google Maps listing (`googleReviewsUrl` in `lib/data.ts`). It links instead of copying the reviews, because those reviews cover every dentist at the practice and Google's terms don't allow saving review text. If both the quotes and the link are empty, the page is hidden from the menu, footer and sitemap.

## Contact form setup

The contact form posts to `/api/contact`, handled by the small Worker in `worker/index.ts`. It emails each message to the office through Cloudflare Email Routing, so no third-party form service sees the messages. Protection: same-origin check, hidden honeypot field, server-side Cloudflare Turnstile check, field length limits, plain-text email only.

No email address is stored in this repository (it is public). Setup, once:

1. **Domain on Cloudflare**: the site's domain must use Cloudflare DNS, with **Email Routing** turned on (Cloudflare dashboard → your domain → Email → Email Routing).
2. **Verify the office inbox** under Email Routing → Destination addresses.
3. **Create a Turnstile widget** (dashboard → Turnstile → Add widget) for the site's hostname. You get a public *site key* and a *secret key*.
4. **Set the Worker secrets**:
   ```bash
   npx wrangler secret put TURNSTILE_SECRET_KEY   # Turnstile secret key
   npx wrangler secret put CONTACT_TO             # the verified office inbox
   npx wrangler secret put CONTACT_FROM           # a sender on your domain, e.g. website@yourdomain.com
   ```
5. **Build with the site key** (it is public, so it is safe in the build environment):
   ```bash
   NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key> npm run deploy
   ```
   Without this variable the form shows "not available yet" instead of accepting unprotected messages.
6. **Rate limit (recommended)**: dashboard → your domain → Security → WAF → Rate limiting rules. Add a rule for URI path `/api/contact`, for example 5 requests per 10 seconds per IP, action Block.

For local testing, Cloudflare's [Turnstile test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) always pass: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`. Run `npm run build` and then `npx wrangler dev` so `/api/contact` is available (`npm run dev` serves pages only).

## Tests

```bash
npm test            # Worker unit tests (Vitest), well under a second
npm run test:e2e    # contact form end to end in Chromium, desktop and mobile (Playwright)
npm run test:all    # both
```

The end-to-end tests start `next dev` themselves on port 3100. The page runs for real in the browser, and its requests to `/api/contact` are handed to the real Worker in `worker/index.ts`, so the origin check, honeypot, Turnstile check and validation all run as in production. Only the outside services are faked: the Turnstile widget, Cloudflare's token check and the email binding, which records messages instead of sending them (see `e2e/fixtures.ts`). Nothing is emailed and no internet access is needed.

The first time on a new machine, install the browser with `npx playwright install chromium`.

## Adding Dr. Khan's photos

Put the image files in `public/images/` and list them in `photos` in `lib/data.ts`. The headshot appears on the home and About pages. Gallery photos switch on the Gallery page and its menu link. Until then those spots are hidden.

## Deployment to Cloudflare Pages

### Initial Setup

1. **Push your code to a Git repository** (GitHub, GitLab, or Bitbucket)

2. **Connect to Cloudflare Pages**:
   - Log in to your Cloudflare dashboard
   - Navigate to "Pages" in the sidebar
   - Click "Create a project"
   - Connect your Git repository

3. **Configure Build Settings**:
   - **Framework preset**: `None` or `Static Site` (IMPORTANT: Do NOT use "Next.js" preset as it may try to use Workers)
   - **Build command**: `npm run build`
   - **Build output directory**: `out`
   - **Root directory**: `/` (or leave empty if repository root)
   
   **Important**: If you see Wrangler/Workers errors, ensure the framework preset is set to "None" or "Static Site", not "Next.js". This is a static export and should be deployed as a static site, not as a Cloudflare Worker.

4. **Environment Variables** (if needed):
   - Add any required environment variables in the Cloudflare Pages dashboard
   - Go to Settings → Environment Variables

5. **Deploy**:
   - Click "Save and Deploy"
   - Cloudflare will automatically build and deploy your site

### Custom Domain Setup

1. **Add Custom Domain in Cloudflare Pages**:
   - Go to your project in Cloudflare Pages
   - Navigate to "Custom domains"
   - Click "Set up a custom domain"
   - Enter your domain name

2. **DNS Configuration**:
   
   **Option A: Domain managed by Cloudflare**:
   - If your domain is already using Cloudflare nameservers, DNS will be automatically configured
   - Cloudflare will create the necessary CNAME record

   **Option B: Domain managed elsewhere**:
   - Add a CNAME record in your DNS provider:
     - **Name**: `@` or `www` (depending on your preference)
     - **Target**: Your Cloudflare Pages URL (e.g., `your-project.pages.dev`)
   - Or add an A record pointing to Cloudflare's IP addresses

3. **SSL/TLS**:
   - Cloudflare automatically provides SSL certificates for custom domains
   - SSL will be enabled automatically after DNS propagation

4. **Wait for DNS Propagation**:
   - DNS changes can take up to 24-48 hours to propagate
   - Usually completes within a few minutes to an hour

### Automatic Deployments

Cloudflare Pages automatically deploys:
- **Production**: Every push to your main/master branch
- **Preview**: Every pull request gets a preview deployment

### Troubleshooting

**Issue: Wrangler/Workers deployment error**

If you see errors about Wrangler or Workers during deployment:

1. **Check Framework Preset**: In Cloudflare Pages dashboard → Settings → Builds & deployments:
   - Set Framework preset to `None` or `Static Site`
   - Do NOT use "Next.js" preset (it may try to use Cloudflare Workers)

2. **Verify Build Output**: 
   - Ensure Build output directory is set to `out`
   - After building locally with `npm run build`, verify the `out` directory contains HTML files

3. **Build Command**: Should be exactly `npm run build` (no additional flags needed)

4. **Static Files**: The `_redirects` file in the `public` folder will be automatically copied to `out` during build for proper routing

## Project Structure

```
dalia-khan-dds/
├── app/                    # Next.js App Router pages
│   ├── about/             # About page
│   ├── services/          # Services page
│   ├── education/         # Education page
│   ├── gallery/           # Gallery page
│   ├── testimonials/      # Testimonials page
│   ├── contact/           # Contact page
│   ├── layout.tsx         # Root layout
│   ├── page.tsx           # Home page
│   └── globals.css        # Global styles
├── components/            # React components
│   ├── Header.tsx        # Navigation header
│   ├── Footer.tsx        # Footer component
│   ├── Hero.tsx          # Hero section
│   ├── ServiceCard.tsx   # Service display cards
│   ├── TestimonialCard.tsx # Testimonial cards
│   ├── GalleryGrid.tsx   # Image gallery
│   └── ContactForm.tsx   # Contact form
├── lib/                   # Utility functions and data
│   └── data.ts           # Static content data
├── public/                # Static assets
│   └── images/           # Image files
└── next.config.js        # Next.js configuration (static export)
```

## Customization

### Updating Content

Most content is stored in `lib/data.ts`. Update the following:
- Services
- Testimonials
- Education and certifications
- Contact information
- About content

### Adding Images

1. Place images in `public/images/`
2. Update image references in components or `lib/data.ts`
3. Use Next.js Image component for optimized images

### Styling

- Global styles: `app/globals.css`
- Tailwind configuration: `tailwind.config.ts`
- Component-specific styles use Tailwind utility classes

## Features

- ✅ Responsive design (mobile-first)
- ✅ SEO optimized
- ✅ Fast loading with static generation
- ✅ Accessible components
- ✅ Smooth transitions and animations
- ✅ Image gallery with lightbox
- ✅ Contact form
- ✅ Professional dental/medical aesthetic

## License

ISC
