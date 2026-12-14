# Research without losing the trail

[Field guide](data.md) · [Conflicting accounts](../prompts/23-conflict.md) · [Privacy](privacy.md)

Start with a question small enough to disprove. “Did these two people share a home in 1930?” gives you something to check. Keep one private note per investigation, including searches that failed. The [National Archives starting guide](https://www.archives.gov/research/genealogy/start-research) and [U.S. census collection guide](https://www.archives.gov/research/census) are useful for U.S. material. Elsewhere, start with the archive responsible for the location and period.

| In the private ledger | What to write |
| --- | --- |
| Question | Person IDs, event, place, date range, competing explanations |
| Source | Creator, collection, call number, page or line, stable link, access date |
| Reading | Exact transcription, original language, ambiguous words, image filename |
| Reasoning | What it supports, contradictions, informant, earlier source it may copy |
| Decision | Status, permission, affected links, one useful next check |

A document may establish that someone received mail somewhere while leaving the residence unknown. A contributed tree can identify a collection to look up. Document the evidence you personally inspected. Leave an image you could not open marked unseen.

## Wikipedia and internal links

Add a dictionary to the top level of the reading copy. Use short, independently written preview text and a checked English Wikipedia article title.

```json
{
  "topics": {
    "Portland": ["Portland, Oregon", "A city in Oregon on the Willamette River."]
  },
  "topicAliases": {"Portland, Ore.": "Portland"},
  "liveWikipedia": false
}
```

Choose precise terms that mean the same thing throughout this archive. If a chapter also mentions Portland in Maine, use full names as keys. Check the article destination yourself. The first appropriate text occurrence gets a raised W. Use `bio.topics` to include a topic in a fact box. A person’s `wikipedia` field must point to a topic about that exact individual, established separately. A blue local name points to an archive profile.

Hover or keyboard-focus an article for a local preview. On touch screens tap the link. **Read article here** contacts Wikipedia inside a frame. The external link remains available if the host blocks embedding. Setting `liveWikipedia` to true allows preview requests for article thumbnails. It sends article titles. Keep it off for offline use. Never put a private name in the topic list.

## WikiTree and FamilySearch

These are distinct comparison indexes under top-level `wikitree` and `familysearch`. Each accepts an object with a `checked` date and a `profiles` array. Keep them empty until you have inspected a real public record. Never create pretend links for the demo.

- Give each row a unique public `key`, a `name`, and optionally `birth` and `death` objects with `date`, `place`, and `qualifier` (guess, before or after). Dates use YYYY, YYYY-MM or YYYY-MM-DD. Keep `records` as an array of source URLs.
- Add `person` only for a reviewed local ID. Set `compare` to true for a possible match. Add the rationale in `note`. Matching an index row never adds parents to the archive.
- A WikiTree row can have `group` (birth, current or other), `parents` and `spouses` (keys present in the same index), `other`, `rank` and `edited`. See [WikiTree’s sourcing guide](https://www.wikitree.com/wiki/Help:Sources) and [candidate prompts](../prompts/28-wikitree.md).
- A FamilySearch row needs its public `url`. Set `direct` to false for a relative named on another page. `kin` maps other indexed keys to parent, spouse, sibling or child. `variants` records conflicting dates. `us` and `branch` are optional filter flags. Use the [record comparison guide](../prompts/29-familysearch.md). Add only reviewed historical entries by hand.

For a permitted surname lookup, Python 3.9+ can capture WikiTree data. This **contacts WikiTree**. Supply the surname as spelled, respect service limits and use new private directories for each run.

```sh
python3 tools/wikitree.py SURNAME private/request-01 private/results-01
```

Review the results and coverage before copying any cleared rows into the reading copy. The collector selects open profiles marked deceased. The raw API responses may contain additional material. Keep them private.

## GEDCOM and Ancestry

1. Store a UTF-8 export as `private/ancestry.ged`. Keep an unmodified backup. Run `python3 tools/ancestry.py` for an offline index in `private/ancestry.json`. It records people, families, sources, event lines, media references and a checksum. It cannot retrieve missing media.
2. Read the index. Make `private/matches.json` with only the GEDCOM IDs you want to review, omitting the surrounding @ signs. Map each to an existing local ID or a new unique lead ID. A shape example is `{"I17":"me","I32":"lead-32"}`. Confirm each identity. Multiple IDs pointing to one person retain separate transcriptions.
3. Run `node tools/import.mjs`. It writes `private/review.json` once. Preserve or rename that file before another run. Inspect dates, locations, living people, text, source titles and relatives. Redact it and copy only approved entries into `archive/import.json`. Keep referenced IDs together.
4. Rebuild. New leads appear separately in People. Existing profiles gain an imported-tree comparison. To accept a relationship, edit the primary people explicitly and cite the supporting source. To map a place, add a reviewed event with its own coordinates and evidence. [Check for duplicates](../prompts/20-namesakes.md).

The two [GEDCOM](https://gedcom.io/specifications/FamilySearchGEDCOMv7.html) downloads are exchange copies. The core tree selects Documented and Family account profiles and omits lead events. The research copy includes other profiles and uncertain events. The exporter uses two partner slots per family, splitting larger sets. Some readers may interpret those slots as gendered. Named relations, direct sibling-only links, detailed biographies and imported comparisons require the JSON archive. Retain it as the master copy.
