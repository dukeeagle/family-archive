# Connection to friends

> My friend Sage Quill’s mom is Robin Reed. Her mom was Hazel Reed. I have a cousin Robin whose mom was my aunt Hazel. Check whether it’s the same family. Sage’s other parent was Ari Quill. Check that side too.

Open **Connection to friends → Compare a friend**. Enter a name and paste what you know. For a known line, start with a parent and use `Robin Reed > Hazel Reed`. Put each branch on its own line. Check dates, relatives and places before choosing a match. **Draw the line** follows parent links from both people to the nearest shared ancestor in the archive.

The search uses the local directory and saved FamilySearch and WikiTree entries. It never edits your tree. A missing match means the archive lacks a connection. **Save research notes** gives the [comparison skill](../.claude/skills/compare-friends/SKILL.md) the clues and candidate profiles.

## Try the fictional case

Run `bun run demo` and open [Sage’s comparison](http://127.0.0.1:49373/#friends). Rowan is two generations below Mae. Sage would be three generations below her. That makes them first cousins once removed if the match to Robin holds. Switch to **Moss line** to see a proposed couple and a missing parent link. Choose **Vale marriage** to see a different family connection. A marriage alone gives no cousin degree.

![Fictional comparison of Rowan and Sage through proposed common ancestors June and Cal Moss](../assets/fictional-cousins.png)

## Keep a private comparison

For a match in your tree, **Save comparison** downloads a JSON file. Reopen it with **Open a comparison file** on localhost. To keep several comparisons available, save each under a distinct filename in `private/friends/`. Run `bun run friends:check`, then `bun run friends` and open [your comparisons](http://127.0.0.1:49374/#friends).

Only this local server loads your saved cases automatically. Keep the files and exported charts private. The ordinary build excludes them. Any relatives you add to `archive/family.json` separately appear in the [reading copy](privacy.md).

## Share selected charts with family

With permission, add `"comparisons": ["sage.json"]` to `private/files.json`, using the filenames you reviewed in `private/friends/`. Follow [the sealing steps](privacy.md#optional-family-files). Anyone with the family key can read the **entire selected files**, including notes and sources. The same key opens all the other family files.

Choose **Connection to friends → Unlock family charts**, or open **Family files** and select **Connection to friends**. Leaving the page locks the charts. Downloaded copies stay readable.

## Editing routes

See the [complete fictional file](../example/friends/sage.json). Each route has a `label` and a `via` ID from the connected archive.

- For a shared ancestor, put the names between the friend and the matched person in `line`, parent first. Exclude both endpoints. If the match is the friend’s parent, use `[]`. If the match is the friend, use `"self": true` instead.
- A name can be an object like `{"name":"Ari Quill","detail":"Leo’s sibling?","gap":true}`. Give the unresolved step in `note`. Each entry in `sources` holds a citation and an optional web URL.
- If the possible common ancestors are outside the archive, choose the last known ancestor on your side as `via`. Put any intervening names in `proposal.left`, and the proposed ancestors in `proposal.common`. The friend’s `line` stops just below them. Explain the gap in `note`. This route stays private.
- For a connection by marriage, choose a direct ancestor on your side as `via`. Put any further names on your side in `marriage.left` and the friend’s side in `line`. Name the two spouses in `marriage.couple` and explain how they connect to each side in `marriage.caption`.
- List only IDs actually added to your side of the tree during this research in `added`. The page counts a person once across routes. The file never creates profiles.

[Research sources](../AGENTS.md#where-to-look) · [Add relatives](../prompts/relatives.md)
