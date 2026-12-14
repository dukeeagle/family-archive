# Field guide

[Start here](../README.md) · [Interview library](../prompts/README.md) · [Research](research.md) · [Privacy](privacy.md)

## The smallest archive

Run `npm run begin` once or create `archive/family.json` directly. This is the complete shape for one person, using a placeholder you replace.

```json
{
  "title": "My family archive",
  "root": "me",
  "people": {
    "me": { "name": "My chosen name", "refs": ["account"] }
  },
  "sources": { "account": ["My first-person account"] }
}
```

For a real session write the speaker’s name, including accents, instead of the placeholder. Use the [fictional archive](../example/family.json) as a field reference only. Save as UTF-8. After editing, run `npm run build` and refresh the browser. If the welcome screen was already running before a manual first edit, restart `npm start`.

The local server at [127.0.0.1](http://127.0.0.1:49372/) serves the reading copy. Set `PORT` to use another port. Run one editor per checkout. Keep a backup before bulk edits. Each build replaces the output, including any sealed files. [Seal again](privacy.md) after a final build.

## People and connections

- Each key under `people` is a permanent ID. Use lowercase ASCII letters, numbers and hyphens. Avoid `all`, `cousins` and built-in object names. A separate unique `slug` controls the profile URL. It defaults to the ID. Changing the display name leaves the URL intact.
- Add `"parents": ["p1", "p2"]` to the child and give each ID its own person entry. Use any number of known parents. Children and shared-parent siblings appear automatically. A known sibling with unknown parents can be listed in `siblings`. Use `partners` and `spouses` only when supported. Each of these is reciprocal.
- For other ties use `"relations": {"Guardian": ["p3"]}`. Add the corresponding role on the other page if known. Keep the speaker’s distinctions between adoptive, birth, step and chosen family in the note. Only the main parent links participate in ancestry calculations.
- Optional fields include `short`, `aka` (alternate names as an array), `life` (display text), `place`, `branch` (a human-readable label distinct from IDs), `note`, `kin`, `compare` (other IDs), `portrait` (one gallery filename) and `photos` (gallery filenames). Top-level `description` and `featured` (ordered person IDs) control the home page.
- Use `status` to describe the link. Options are `Family account` (default), `Documented`, `Probable`, `Proposed`, `Disputed`, `Lead` and `Tree lead`. A Tree lead has a searchable profile outside the connected tree. When an uncertain edge would mislead, keep it in a note or the import comparison. The full tree draws parent links. Profiles and Cousins include other roles.
- The starting profile is at `/person/me` if its ID is me. Use `/#tree/cousins/<slug>` for another viewpoint. Use the copy buttons to retain the viewpoint and selected section.

## Sources, biographies and chapters

A source key points to a list containing a label and an optional ordinary HTTP(S) URL. Include the person, document, page or timestamp and date when known. Never put a private URL or access token in the reading copy. A source can be a recollection. Place the relevant keys in `refs`.

Here is a fictional `bio` value. A paragraph is a pair of text and source keys. Add this value only to a person whose sources already exist.

```json
{
  "work": "In my own words",
  "intro": ["I remember the kitchen clock.", ["account"]],
  "sections": [
    ["The move", ["We carried it upstairs in a tea towel.", ["account"]]]
  ],
  "facts": {"First home I remember": "Seattle"},
  "links": {"My interview": "account"},
  "topics": ["Seattle"]
}
```

Define any topic in [the Wikipedia dictionary](research.md) first. Omit unused fields. The introduction is required. Each section starts with its heading, then one or more paragraphs. The biography builds a contents list, inline references and backlinks. Headings and section order determine section links. A memorial is a separate `memorial` object containing `year`, `memory` and `links`, which maps source keys to button labels.

For shared chapters use a top-level `stories` object keyed by stable story ID. Each entry has a `title`, a `focus` person ID, and `sections` in the same shape as a biography. Optional fields are `date`, `summary`, `people` (other IDs) and `image`. A story paragraph may take a third element, a gallery filename. Full names in prose link automatically when unique. Review the text around namesakes.

## Records and geography

List cleared JPG, PNG or WebP files in `gallery` as filename → [caption, source key]. Place the files under `archive/images/`. The first becomes the cover. For a downloadable report put a PDF in `archive/reports/` and list its filename → label under `reports`. Use letters, numbers, underscores and hyphens before the file extension. Confirm permission and strip unwanted metadata first.

Each entry in the top-level `events` array records one observation for one person. For example, this fictional memory uses a city center.

```json
{"id":"me","year":1991,"date":"About 1991","kind":"Residence","place":"Portland, Oregon","lat":45.52,"lon":-122.68,"note":"I remember the pantry.","memory":true,"refs":["account"]}
```

Use numeric latitude and longitude. Keep an undated or unlocated account in prose. `year` positions a dated record, `until` gives a known end, and `date` preserves the source wording. Use `kind` to distinguish Residence, Visit, Mailing address, Birth, Arrival, Baptism, Death and other events. Set `address` explicitly for a contact listing. Use Region and `"precision":"region"` for an area.

Use `memory` for recollections, `lead` for unverified matches, `evidence` for a more specific label, and `scan` for a gallery filename. A lead stays off the aggregate map until requested. Memories and leads do not draw travel paths. Keep separate observations even if they share a year. The zero-based final segment of `/#globe/me/1991/0` selects a same-year observation in input order.

[Try a move interview](../prompts/17-moves.md) · [Write a biography](../prompts/31-biography.md) · [Leave a handoff](../prompts/35-next-visit.md)

## Art for the home page and chapters

Follow [Find the landscape that belongs here](../prompts/37-art.md). For each cleared image, add a gallery entry with the credit and a source key as usual. Include an entry in `artworks` to keep it out of the family documents and automatic cover selection. Choose one by filename for `panorama`. For a chapter, use the artwork filename in the story’s `image` field.

These are field placeholders. Supply an actual image, museum link, credit and rights statement only after verification.

```json
{
  "sources": {"painting": ["Artist, title, year · collection and item ID · rights", "https://example.org/object"]},
  "gallery": {"shore.jpg": ["Artist, Title, year", "painting"]},
  "artworks": {"shore.jpg": {"alt": "Describe what is visible", "context": "Explain the connection to this chapter or place.", "position": 52}},
  "panorama": "shore.jpg"
}
```

Merge these fields into the existing dictionaries. The optional vertical position is a percentage from 0 to 100, default 50. The full image opens in the zoom viewer. Keep its credit and object link available even when the wide crop hides an edge.
