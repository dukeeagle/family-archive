# Records and imports

[Recommended sources](../AGENTS.md#where-to-look) · [Worked examples](../prompts/README.md)

Keep a log in `private/`. For each lookup, record the person ID, claim, date range, collection, search terms and result. Include unsuccessful searches and any gaps in coverage. Save the page or line, stable URL, access date and exact reading. Flag uncertain letters, copied sources and images you could not inspect.

Cite the narrowest claim the record supports. A mailing address may establish contact without proving residence. Keep conflicting dates with their respective sources. Give readers the [reasons for your conclusion](writing.md) in a footnote, even when the full search log stays private.

## Wikipedia and internal links

For links to a relative, story, source or scan, see [linked articles](articles.md). Add public topics at the top level. Use verified English article titles and original preview text.

```json
{
  "topics": {
    "Seattle": ["Seattle", "A city on Puget Sound in Washington state."]
  },
  "topicAliases": {"Seattle, Wash.": "Seattle"},
  "liveWikipedia": false
}
```

A raised W links the first matching phrase. Use unambiguous keys. Include a topic in `bio.topics` for the fact box. A person’s `wikipedia` field requires a verified article about that individual.

Hover or focus for a local preview. **Read article here** loads Wikipedia in a frame. Enabling `liveWikipedia` sends article titles for thumbnails. Keep private names out of [topics](../prompts/wikipedia.md).

## WikiTree and FamilySearch

Top-level `wikitree` and `familysearch` each take a `checked` date and a `profiles` array. Add only [reviewed historical entries](../prompts/trees.md).

- Each row needs a unique public `key` and `name`. Optional `birth` and `death` objects take `date`, `place` and `qualifier` (guess, before or after). Use YYYY, YYYY-MM or YYYY-MM-DD. List source URLs in `records`.
- Set `person` to a local ID. For a possible match add `compare: true` and explain it in `note`. Matches never add parents automatically.
- WikiTree accepts `group` (birth, current or other), `parents` and `spouses` (same-index keys), `other`, `rank` and `edited`. See [WikiTree citations](https://www.wikitree.com/wiki/Help:Sources).
- FamilySearch requires a public `url`. Set `direct` to false for relatives named on another page. `kin` maps keys to relationships. Use `variants` for conflicting dates. Optional filters include `us` and `branch`.

For an authorized surname lookup, this command sends the surname to WikiTree. Use new private directories for each run.

```sh
python3 tools/wikitree.py SURNAME private/request-01 private/results-01
```

The collector selects open profiles marked deceased. Keep raw responses private and review entries before copying them.

## GEDCOM and Ancestry

1. Back up the UTF-8 export and save it as `private/ancestry.ged`. Run `python3 tools/ancestry.py` offline to create `private/ancestry.json`. Both Python tools require Python 3.9+.
2. Map selected GEDCOM IDs without @ signs to local IDs in `private/matches.json`, e.g. `{"I17":"me","I32":"lead-32"}`. Multiple records mapped to one person retain separate transcriptions.
3. Run `bun tools/import.mjs`. It creates `private/review.json` once. Check namesakes, living people, notes and source titles. Copy only cleared entries into `archive/import.json`, retaining referenced IDs.
4. Run `bun run build`. New leads appear in People. Existing profiles gain a comparison. Add verified relationships and [map events](data.md#records-and-geography) explicitly with citations.

The core [GEDCOM](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html) includes Documented and Family account profiles and excludes lead events. The research export includes uncertain entries. The exporter splits larger parent sets into pairs. Some readers interpret these slots as gendered. Keep the JSON for named relationships, sibling-only links, biographies and comparisons.
