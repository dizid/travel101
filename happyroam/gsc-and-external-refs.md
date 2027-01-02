# HappyRoam domain move: Search Console and external references (T-1225, 2 Jan 2027)

Read-only check. Nothing was changed in Search Console, DNS, Netlify, Stripe or any profile.

## 1. Search Console: NOT checked
No working read-only Google login was available to this session (the stored logins are expired or rejected).
So the two properties, their sitemaps and any Change of Address are **unknown**.

| Item | happyroam.dizid.com | happyroam.travel |
|---|---|---|
| Property present in Search Console | unknown | unknown |
| Verification type | unknown; no TXT or HTML file of its own (a `dizid.com` domain property would cover it; dizid.com has Google TXT records) | unknown; the domain has a Google verification TXT record |
| Sitemap submitted / status / last read | unknown | unknown |
| Google-selected canonical | unknown | unknown |
| Change of Address filed | n/a | unknown |

### Public evidence (what the site tells Google)
- `https://happyroam.travel/` and `www` rules: 301 to the same path on happyroam.dizid.com (checked `/`, `/sitemap.xml`, `/robots.txt`, `/blog`, one attraction page). `/blog` ends in a 404 on the new domain, and so does that attraction page.
- `https://happyroam.dizid.com/sitemap.xml`: 200, 919 URLs, all on happyroam.dizid.com. `robots.txt` names it.
- Canonical: self-referencing on happyroam.dizid.com (home, one attraction page, one guide).
- A web search still returns happyroam.travel page URLs (attractions, festivals), so old URLs are still known to search engines.

### To finish in Search Console (about 5 minutes, glaswerk@gmail.com)
1. Are both properties listed? Add a domain property for happyroam.travel if not (its TXT record may already verify it).
2. happyroam.dizid.com: Sitemaps: is `https://happyroam.dizid.com/sitemap.xml` there? Note status and last read. If absent, submit it.
3. happyroam.travel: Sitemaps: note what is listed.
4. happyroam.travel: Settings, Change of address: filed? If not, file it to happyroam.dizid.com. Both properties must be verified.
5. URL inspection on one old and one new page: note the Google-selected canonical.

## 2. External references to happyroam.travel

| Where | URL | What it says | Action |
|---|---|---|---|
| Web search index | https://happyroam.travel/attractions/ban-bang-rong-mangrove-fishing-village-attraction | "HappyRoam Thailand" | redirects, but the page is gone (404 "Page not found", not in the sitemap) |
| Web search index | https://happyroam.travel/festivals | "Thai Festivals & Events" | same |
| GitHub pull requests | https://github.com/dizid/travel101/pull/16 | "Move HappyRoam to happyroam.dizid.com; happyroam.travel 301s to it" | history, leave |
| Netlify site settings | primary domain | happyroam.travel (happyroam.dizid.com is the alias) | switch before the domain expires |
| Repo: calendar export | `src/utils/export.ts`, `src/utils/ninetyDayCalendar.ts` | `UID:...@happyroam.travel` | identifiers, not links; keep (changing them duplicates calendar entries) |
| Repo: `db/migrations/019_growth_guides.sql` | 3 links | `https://happyroam.travel/` | none of the 31 live guide pages contains it; no action |
| Repo: `netlify.toml` | redirect rules | old domain to new | keep |

### Checked, no mention found
- GitHub: profile (empty bio link), profile README and repo homepage all point to happyroam.dizid.com or do not name the old domain.
- dizid.com (all 69 sitemap URLs, `/hire`, `/projects`, `/api/projects`), playground.dizid.com, finish.dizid.com, foreground.info home pages.
- Stripe: the HappyRoam webhook is on happyroam.dizid.com (enabled); product has no URL.
- Directory listings: none found by web search.

### Not checkable without login
- LinkedIn profile (blocks scripts), X and Instagram bios (page source shows no mention, but this is weak evidence).
- Malt: live profile not checked; the prepared Malt texts do not mention HappyRoam.

## For Chief (recommended, not executed)
1. **Renew happyroam.travel** (expires 15 Jan 2027). If it lapses, the 301s stop after about two weeks, and Change of Address stops helping. Google advises keeping move redirects at least 1 year.
2. Do the 5-minute Search Console check above (needs Marc, or a fresh read-only login).
3. Make happyroam.dizid.com the Netlify primary domain (needs Marc's OK).
