# Reporting metrics

## Scope

July and August support website trend, channel aggregates, reported gross website sales, refund exposure, and the reported contribution figure. Product, SKU, return reason, customer segment, creative, investigation, and scenario detail come from the August fixture. Shopify-level reasons and cohorts cannot be joined to products, and marketplace totals cannot be joined to customer segments or attributed ad cohorts. Unsupported combinations return an unavailable state. Source coverage and saved August demo actions describe the fixture itself.

## Return rates and attribution

Return rates are customer-initiated returns divided by eligible orders. RTO remains a separate measure. In the reasons tab, each count is divided by the 269 August website returns. Other is a known category and a separate unknown count is unavailable. Customer and SKU rates retain their displayed denominators. The 40% figure represents general website source attribution. Exact creative-level coverage is unavailable. Creative ROAS values come from the attributed mock cohorts and do not support a spend decision by themselves.

## Revenue bridge and scenario

The bridge subtracts reported refund exposure from gross website sales. The resulting illustrative amount does not establish reconciled net retained revenue. The reported Overview margin is reproduced from the fixture without recalculation.

The simulator keeps August orders and gross sales fixed. Scenario returns equal rounded orders × assumed return rate. Avoided returns are the difference from the observed August baseline, floored at zero. Pickup savings use ₹160 per avoided pickup. Additional retained revenue uses ₹2,150 per avoided refund. Scenario contribution is baseline contribution plus pickup savings plus 30% of additional retained revenue. The UI labels scenario contribution divided by gross sales explicitly. Exactly 12% does not meet the below-12% target.

The agreed contribution margin is contribution divided by reconciled net retained revenue. Phase 5 must reconcile order-level sales, refunds, net retained revenue, and corresponding costs before calculating it. Scenario assumptions are illustrative and may differ from the aggregate refund amounts in the bridge.
