# RFC Live

A responsive Gonzaga Rudolf Fitness Center (RFC) traffic-planning dashboard prototype (BMIS 235).

> **All gym and pool numbers are SAMPLE / DEMO data.** Nothing is connected to RFC systems or student check-in
> records. Every page says so (SAMPLE DATA tags + footer). Do not present it as live occupancy.

## Pages
| File | What it does |
| --- | --- |
| `index.html` | Home: today's sample estimate, **Explore Gym Occupancy**, pool summary, **Official Pool Schedule** link |
| `gym.html` | Day buttons redraw the occupancy chart; **View Full Week** expands/collapses the weekly table |
| `pool.html` | Tap lanes 1–6 to toggle available/occupied; **Reset Example** restores the example; schedule link |
| `trends.html` | Weekly bar chart; **Refresh Sample** generates a new random sample week (labelled as random) |
| `styles.css` / `script.js` | Shared by every page |
| `sw.js` | Retired service worker. It deletes old caches and unregisters itself. **Keep this file.** |
| `wrangler.jsonc`, `.assetsignore` | Cloudflare Workers config (`.assetsignore` keeps config files off the public site) |

## Sample data
Edit `DEMO_DATA` at the top of `script.js` (hourly sample values for each day, 6 AM–10 PM, and default pool lanes).
The estimate range, weekly peak, peak hour, quiet window and tip text are all computed from that one object.
Lane toggles and Refresh Sample are kept only for the current browser tab (sessionStorage). Nothing is sent anywhere.

## Images (`assets/`)
* `header-gym.jpg`, `pool-water.jpg`: background photos **without** any text, logos, buttons or lane dots.
* `bulldog.png`: the Gonzaga bulldog from your supplied image, with its background made transparent.
* `campus.jpg`: campus building crop used in the tip card.

The supplied gym/pool files were screenshots of the finished design (text, status bar, bulldog and lane dots were
already baked into the pixels), which is why things appeared twice. The backgrounds here were rebuilt from those
files by removing the baked-in graphics. If you have the original un-edited photos, drop them in with the **same file
names** (`header-gym.jpg`, `pool-water.jpg`); the CSS crops them with `background-size: cover`.

## Run locally
Open `index.html` in a browser. No build step.

## Deploy (Cloudflare Workers + GitHub)
Connect the repo in Cloudflare (Workers & Pages) with: Build command = *(blank)*, Deploy command = `npx wrangler deploy`,
branch = `main`. Every push to `main` redeploys. Or deploy by hand from this folder with `npx wrangler deploy`.
