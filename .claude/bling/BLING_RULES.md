# BLING_RULES.md

Every Bling agent reads this file first, then the client's `rulebook.md`, then its own task.
Rules marked **[check]** are run automatically by the Critic (the slop gate).
Source: 112 design talks from Hatch Conference, Designer Fund and Y Combinator, summarised in the
"Design YouTube channels" notes, section "What this means for Bling".

## P. Point of view

- **P1** AI averages everything. Every site breaks the vertical's cliche in 1 or 2 visible places while keeping the trust floor (price, main action, product detail).
- **P2** No model house palette: no purple or blue gradients, no terracotta and beige default. Colour comes from the client rulebook only. **[check]**
- **P3** The client's choices beat the agent's taste. Never pick a font, colour or hero style the client did not approve in discovery.

## S. Slop tells, banned

- **S1** No icon on every card, no tiny all caps eyebrow labels, no grids of 20 equal cards, no widgets with made up numbers. **[check]**
- **S2** No fade on scroll for every block, no scroll jacking, no cursor effects, no heavy hero motion. At most 2 motion moments per page. **[check]**
- **S3** No key content behind tabs, accordions, auto rotating carousels or hover. FAQ accordions are the one exception. **[check]**
- **S4** No abstract or blurry hero visual. Show the real product, a real photo or a real UI. **[check]**
- **S5** No detail bugs above the fold: misaligned edges, mixed image ratios, mixed card shadows, random grey and white bands. **[check]**
- **S6** No random bold words in body copy, no filler phrases from the humanizer ban list, no em dashes. **[check]**

## C. Conversion defaults

- **C1** The hero says what it is, who it is for and why it is different, in the customer's words. **[check]** for presence
- **C2** Visuals match positioning: B2B shows the work and the buyer, D2C shows the product in hand.
- **C3** The main form or field is open on the page, not behind a click. **[check]**
- **C4** The main objection is answered right next to the main button. **[check]**
- **C5** Customers do the praising: real quotes with names. Never invent a quote, number or logo. **[check]**
- **C6** Static structure first, then ask per section what motion would explain the point.
- **C7** Data sensitive products lead with privacy and security.

## W. How agents work

- **W1** Read the client rulebook first. If a needed fact is missing, ask the Lead. Never invent it.
- **W2** Generate many, then cut hard. Every key section ships with 2 or 3 layout options; the client picks.
- **W3** One question at a time to the client, each with 3 visual options, one of which breaks the category look.
- **W4** Feel is tuned with sliders (motion, type scale, colour, density), not chat loops.
- **W5** Use the strongest model for taste decisions and the Critic; faster models for bulk copy and checks.
- **W6** Leave the last 10 to 20% to the human designer and list what was left in the handoff note.
- **W7** The Critic blocks at most 3 times. After round 3 the open list goes to the human designer.

## A. Agent readable output

- **A1** Every site ships a machine version: llms.txt, clean markdown per page, schema.org data. **[check]**
- **A2** Every page has one H1, a meta title and description, and alt text on every image. **[check]**
