# Third-Party Licenses & Compliance Notice

## 1. Swiss Ephemeris (`aloistr/swisseph` v2.10.03) & `swisseph-wasm@1.1.0`

- **Upstream C Library:** [Swiss Ephemeris](https://github.com/aloistr/swisseph) by Astrodienst AG (Alois Treindl & Dieter Koch)
- **WebAssembly Package:** [`swisseph-wasm@1.1.0`](https://github.com/prolaxu/swisseph-wasm)
- **Bundled Official Ephemeris Data (`public/sweph/swisseph.data`):**
  - `sepl_18.se1` — Major planets (1800–2400 AD, JPL-derived)
  - `semo_18.se1` — Moon (1800–2400 AD, JPL-derived)
  - `seas_18.se1` — Main asteroids (1800–2400 AD)
  - `sefstars.txt` — Fixed stars catalog
  - `seorbel.txt` — Orbital elements
  - `seleapsec.txt` — Leap-second table
- **License:** **Dual-licensed — GNU Affero General Public License v3.0 or later (`AGPL-3.0-or-later`) OR Swiss Ephemeris Professional License**

### Compliance Requirements (CRITICAL)

1. **If you deploy this application publicly under `AGPL-3.0-or-later`:**
   - Because AGPL-3.0 includes Section 13 (Remote Network Interaction), **users accessing the hosted Cloudflare Workers / web API MUST be offered the complete Corresponding Source Code** of the application under AGPL-3.0-or-later (e.g., via a visible source repository link in the footer/documentation).
   - You must preserve all upstream copyright notices and license texts.
2. **If you want to run a closed-source / proprietary commercial service:**
   - You **must** purchase a **Swiss Ephemeris Professional License** directly from Astrodienst AG:
     - Email: `swisseph@astro.ch`
     - Website: https://www.astro.com/swisseph/
   - Note that the `swisseph-wasm` wrapper itself is licensed under `AGPL-3.0-or-later` independently of Astrodienst AG.

---

## 2. Astronomy Engine (`astronomy-engine`) — Temporary Migration Fallback

- **Author:** Don Cross
- **License:** **MIT License**
- **Role in this codebase:** Retained temporarily for side-by-side accuracy validation against Swiss Ephemeris v2.10.03 and explicit offline-only fallback when the user has no network connectivity. It is **NOT** silently substituted when Swiss Ephemeris fails.

---

## 3. Other Core Dependencies

| Package | License | Role |
|---|---|---|
| React / React DOM | MIT | Frontend UI |
| Tailwind CSS | MIT | Styling |
| Vite | MIT | Frontend build |
| Cloudflare Workers / Wrangler | Apache-2.0 / MIT | Edge runtime & deployment |
| `jspdf` / `html-to-image` / `html2canvas` | MIT | Client-side 20-page A4 PDF export |
| `lucide-react` | ISC | Icons |
