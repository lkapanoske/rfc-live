# RFC Live

A responsive Gonzaga RFC traffic-planning dashboard prototype for the BMIS 235 final project.

## Run locally
Open `index.html` in a browser. No build tools or dependencies are required.

## Deploy with GitHub Pages / Cloudflare Pages
Upload `index.html`, `styles.css`, `script.js`, and the `assets` folder to the root of your GitHub repository. For Cloudflare Pages, connect the GitHub repository and use:
- Framework preset: None
- Build command: (leave blank)
- Build output directory: `/` (or `.` if the dashboard asks for a relative path)

## Demo data
The sample values live in the `DEMO_DATA` object at the top of `script.js`. Update these values when you have approved RFC information. The current occupancy chart and peak-week callout are illustrative and are not connected to RFC systems. Pool lane availability is also sample data.

## Notes
- The greeting changes automatically based on the visitor's local time.
- The pool schedule link points to Gonzaga's official RFC aquatics schedule page.
- This prototype does not collect personal information or connect to student check-in records.
