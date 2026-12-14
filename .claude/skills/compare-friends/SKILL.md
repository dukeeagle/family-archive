---
name: compare-friends
description: Check how closely two people might be related. Use for a friend’s name, family clues, a proposed cousin degree or a saved comparison with alternate routes.
---

# Compare a friend

Start with the archive’s root and what the friend supplied. Keep the friend’s notes in `private/`. Keep their name out of query strings. Only [seal a chart](../../../docs/friends.md#share-selected-charts-with-family) when the user approves the entire comparison for everyone with the family key. Leave it out of the public archive. Follow the [permission rules](../../../AGENTS.md#privacy) for living people.

1. Read `archive/family.json` and any reviewed imports. Check both parent branches, birth names, siblings, towns, dates and saved FamilySearch and WikiTree IDs. Keep [namesakes](../../../prompts/identity.md) distinct. If records can’t separate them, ask for the smallest useful clue using the [optional question tool](../../../AGENTS.md#questions).
2. Work back from both people, one household at a time. Search the [local collections](../../../AGENTS.md#where-to-look) for each place and period. Look for closer ties through ordinary families first. Check a proposed distant line against nearer branches. Repeated online trees count as one lead.
3. For each step, record who names the child and parent, a locator and the URL or a private citation. Compare dates and places. Identify the first missing link on each side. A marriage between relatives can connect two families without making the friends cousins.
4. If asked to grow the tree, save the original IDs before editing. Add only independently supported relatives on the user’s side with citations. Keep proposed links in the comparison. List each genuinely new ID on its routes so the page counts it once.
5. Save the [comparison JSON](../../../docs/friends.md) under `private/friends/`. Use a separate route and source list per hypothesis. Put unconfirmed extensions in `proposal`. Name the proposed common ancestors and count generations on both sides. If no route reaches the tree, keep a research note with the last supported generations and next record to check. Never invent an intermediate person to get a chart.
6. Run `bun run friends:check` and `bun run friends`. Inspect both lines, the uncertain links, source list and downloaded PNG. Report the closest supported relationship first, then any shorter possible route and its gap. If none is supported, say so. The chart follows recorded parent links and cannot establish DNA relatedness.
