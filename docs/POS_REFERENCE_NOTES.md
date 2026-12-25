# POS reference study

Reviewed the public README, file tree, billing entry point and selected business components and data definitions. No reference code, styling, text or assets are included in Niaa.

## [Fashion POS](https://github.com/anand-exe7/Fashion-POS)

The README describes catalog, billing, order history, analytics and invoice sharing. The home entry loads the billing screen. Its main screen combines catalog search, editable bill lines, discount and payment inputs, with order and analytics tabs. The item selector supports arrow keys, Enter and Escape and moves focus to the price field after selection. The SQL model separates orders and item snapshots. The screen is effective for quick counter entry, although its large combined component makes individual workflows harder to maintain. Niaa uses its existing variant inventory and tax snapshots.

## [Chayakkada KOT](https://github.com/cenexasystems/Chayakkada-kot)

The file tree includes billing, catalog, orders, kitchen queue, inventory and analytics screens. Billing maintains a draft and supports counter or tab workflows, payment splits and printing. The kitchen view groups tickets by production stage and provides clear next actions. Its searchable item selection and large controls suit a busy counter. A separate production board is useful for tailoring, while restaurant tab and kitchen terminology do not fit the boutique. The billing draft and stage views informed the proposed Niaa workflow.

The reference repositories were consulted for workflow ideas only. Their source was not copied.
