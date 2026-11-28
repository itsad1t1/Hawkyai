# Hawky Return Intelligence UI

Hawky.ai is the product identity. Breltz Bags is the customer workspace. The sidebar separates the product mark and name from the customer name, and the demo personas represent Breltz roles.

The [public Hawky.ai site](https://hawky.ai/) informed the warm cream surfaces, near-black text and navigation, coral accents, tightly tracked headings, and compact monospaced labels. The page hierarchy follows the return intelligence workflow, from overview and inputs to evidence, actions, and scenarios. The app uses an original dashboard layout and product mark based on a pulse icon.

Design tokens live in `frontend/src/app/globals.css`. The app uses a system sans-serif stack, warm surface and border tokens, dark navigation, muted coral for attention, and green for favourable states. Numbers use tabular formatting. Briefs and panels use compact spacing, subtle borders, and moderate radius.

Tables have captions and keyboard-scrollable regions. Charts provide labelled numeric summaries. The sidebar collapses to a menu at narrow widths. Mock figures, reports, persona switching, simulated decisions, and scenario estimates are labelled in the UI. The design reference covers public material.

## Phase 2.1 refinement

The [public Creative Analysis page](https://hawky.ai/features/creative-analysis) informed the evidence-to-action flow. The Overview leads with the claim mismatch, observed return count, and cohort refund exposure. Investigations places the financial impact above distinct evidence and hypothesis panels, with supporting records available on demand. Creative rows use a reusable media tile and compare the creative claim with the approved specification side by side.

Smaller headings, a narrower navigation rail, denser consistent controls, and a bounded content width bring the first decision into view sooner. Coral identifies priority and action, while status text and icons provide meaning independent of colour. The styling uses flat surfaces with a shadow reserved for the floating assistant. Numeric tables remain independently scrollable on narrow screens. Platform monograms distinguish demo sources and avoid implying live connections.

Fixture values and calculations are unchanged. The Experiments estimate assumes ₹2,150 per avoided refund, while Overview presents ₹5.42L in aggregate website refund exposure. These figures have different inputs and should be reconciled before using the simulation for business decisions.

## Phase 2.3 reporting and visualization

Reporting preferences persist across the seven workspace routes. The toolbar shows period and cohort controls, active selections, and reset. Charts and tables share typed fixture adapters. Bar and scatter interactions have equivalent labelled buttons, and each chart has an accessible description or associated table. Unsupported periods, filter intersections, and missing records have explicit states.

The creative gallery uses original local SVG illustrations with a visible mock label. Creative, investigation, and fixture evidence links use existing IDs. Summaries disclose where detailed records are unavailable. The scenario and revenue bridge label gross sales and inferred amounts explicitly. See [metric definitions and limitations](METRICS.md).
