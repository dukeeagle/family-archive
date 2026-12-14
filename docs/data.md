# Editing the archive

Run `bun run begin` for interactive setup or pipe JSON on standard input. For each parent, use a name alone or include dates and a place as in this fictional example.

```sh
bun run begin <<'JSON'
{
  "name": "John Smith",
  "parents": [
    {"name": "Louise Tremblay", "life": "Born around 1964", "place": "Québec City"},
    {"name": "Alex Smith", "life": "Born around 1961", "place": "Duluth, Minnesota"}
  ]
}
JSON
```

The command creates `archive/family.json` once. An optional `memory` string becomes the introduction. On Home, use **Add to my biography** to write freely or pick a question. To start manually, use this minimum file.

```json
{
  "title": "My family archive",
  "root": "me",
  "people": {"me": {"name": "My name", "refs": ["account"]}},
  "sources": {"account": ["My first-person account"]}
}
```

After edits, run `bun run build` and refresh. Restart `bun run start` if you created the first file while the welcome page was open. Set `PORT` for another port. Each build replaces `dist/`, including [sealed files](privacy.md).

## People and connections

- Use permanent IDs with lowercase letters, numbers and hyphens. Avoid `all`, `cousins`, `compare` and built-in object names. A unique `slug` defaults to the ID, as in `/person/me`.
- Give a child `"parents": ["p1", "p2"]` with one ID per known parent. The app derives children and shared-parent siblings. Use `siblings` for siblings whose parents are unknown. The arrays `siblings`, `partners` and `spouses` work both ways. [Add cousins](../prompts/relatives.md).
- Use `"relations": {"Guardian": ["p3"]}` for other roles. Add the reverse role separately. Only parent links determine ancestry. Describe adoptive, step and other ties in the speaker’s terms.
- Optional fields include `short`, `aka` (alternate names), `life` (date text), `place`, `branch` (distinct from IDs), `note`, `kin`, `compare` (IDs), `portrait` (filename) and `photos` (filenames). Set the home page’s `description` and `featured` IDs at the top level.
- `status` defaults to `Family account`. Other values are `Documented`, `Probable`, `Proposed`, `Disputed`, `Lead` and `Tree lead`. A Tree lead stays searchable outside the connected tree. Keep unproved parentage in a note or [comparison](research.md#wikitree-and-familysearch).

## Sources, biographies and chapters

Each entry in `sources` holds a label and an optional public URL. Include the creator, document, page or timestamp and date. When the evidence needs [explanation](writing.md), append a short note to the label. It appears everywhere you cite that key. This fictional interview supplies the next two paragraphs.

```json
{
  "sources": {
    "account": ["Recorded interview, 4 May 2024, 08:12. The speaker dates the move to 1991 and refers to the first month on the job as “that June.”"]
  }
}
```

Use `refs` for general sources about a person. For a biography, list source keys after the text of each paragraph they support. Biographies show numbered footnotes. Chapters show expandable sources.

```json
{
  "bio": {
    "intro": ["I moved to Seattle in 1991.", ["account"]],
    "sections": [
      ["Work", ["I started at the ferry terminal that June.", ["account"]]]
    ],
    "facts": {"Occupation": "Deckhand"},
    "links": {"Interview": "account"},
    "topics": ["Seattle"]
  }
}
```

Only `intro` is required. Define [topics](research.md#wikipedia-and-internal-links) before linking them. A memorial takes `year`, `memory` and `links` mapping source keys to button labels.

For a [chapter](../prompts/profiles.md), add an entry under `stories` with `title`, `focus` (person ID) and `sections` as above. Optional fields are `date`, `summary`, `people` (IDs) and `image`. Story paragraphs accept a third element, a gallery filename. Unique full names link automatically.

## Records and geography

Put cleared JPG, PNG or WebP images under `archive/images/`. Map filenames to [caption, source key] in `gallery`. The first family image becomes the cover. For PDFs use `archive/reports/` and map filenames to labels in `reports`. Use letters, numbers, underscores and hyphens before the extension. Remove private metadata.

Add one entry to `events` per dated observation.

```json
{"id":"me","year":1991,"date":"About 1991","kind":"Residence","place":"Seattle","lat":47.61,"lon":-122.33,"memory":true,"refs":["account"]}
```

- Use `year` to position the event, `until` for a known end and `date` for the source wording. Keep undated or unlocated events in prose.
- Distinguish Residence, Visit, Mailing address, Birth and Baptism in `kind`. Use `address` for a contact listing or `"precision":"region"` for an area.
- Set `memory` for recollections, `lead` for tentative matches, `evidence` for a label and `scan` for a gallery filename. Memories and leads draw no travel paths. The final number in `/#globe/me/1991/0` selects the same-year observation in input order, starting at zero.

## Art for the home page and chapters

[Find a local work](../prompts/art.md). Merge these fields into the existing dictionaries using the actual credit and catalog URL.

```json
{
  "sources": {"painting": ["Artist, title, year · collection and item ID · rights", "https://example.org/object"]},
  "gallery": {"shore.jpg": ["Artist, title, year", "painting"]},
  "artworks": {"shore.jpg": {"alt": "Describe the image", "context": "Explain the family connection", "position": 52}},
  "panorama": "shore.jpg"
}
```

Listing an image in `artworks` excludes it from family documents and cover selection. Use `panorama` for Home or `image` on a story. Vertical crop position ranges from 0 to 100 and defaults to 50.
