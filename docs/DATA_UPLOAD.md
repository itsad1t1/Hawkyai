# Account dataset upload

Open **Pilot analysis**, choose a JSON file or paste the JSON into **Source bundle**, and select **Save and apply dataset**. The valid upload replaces the active dataset for that Clerk account. It persists across devices and sign-ins in Neon. A validation error leaves the active dataset intact. Preview and production accounts are stored separately.

Download [the Breltz discovery simulation](../frontend/public/samples/breltz-return-pilot.json) or select **Load sample records** on the same screen. It contains 500 synthetic attempted orders over July and August 2026, 92 linked support tickets and QC inspections, eight monthly spend rows, creator codes, and product specifications. The channel rates, COD mix and RTO, listing and creative issues, and pickup costs reflect patterns described in the discovery call. The file contains invented order records and illustrative costs.

## JSON fields

| Field | Contents |
| --- | --- |
| `name` and `data_kind` | Dataset label and either `synthetic` or `provided` |
| `orders` | Up to 2,000 de-identified records with unique IDs, ISO order dates, channel, payment, six-digit pincode, SKU, colour, cohort, shipment outcome, gross, COGS, fees, outbound and refund in whole rupees. Optional UTM, creator code and survey identify a creative. |
| `tickets` and `inspections` | Link at most one row from each source per order ID. Inspections include grade, reverse pickup, handling, markdown and days, and apply to post-delivery returns. |
| `spend` | One row per creative and month, with spend in whole rupees. Use `YYYY-MM` in `month` for monthly margin. Supply an empty array when paid spend is known to be zero. |
| `creator_codes` | Code-to-creative mapping. Use the creative labels from spend. |
| `specifications` | SKU-to-spec mapping with capacity in liters and laptop size in inches. |
| `simulation_costs` | Optional `one_time` implementation cost and `monthly` recurring cost, in whole rupees. Blank costs default to zero and are disclosed in Simulation. |

Use the logistics, sales, support, inspection, and advertising exports for the same reporting window. Missing inputs leave the affected metric unavailable. Simulation recalculates volume and the baseline from the selected period and channels, weights the return rate by delivered orders, and weights pickup costs by observed returns with inspection coverage. The default modeled improvement for an upload is 25% relative, with editable assumptions.

Simulation also uses refund amounts, incremental cost of goods, pickup, QC handling and markdowns to estimate the financial effect of an avoided return. The selected period’s baseline revenue and contribution scale to simulated delivery volume. For channel subsets, shared ad spend is allocated by delivered gross sales. Break-even includes the action costs over the selected horizon, and payback divides upfront cost by monthly savings after recurring costs. The bundled sample includes illustrative action costs. Existing uploads can use the new calculation without re-uploading.
