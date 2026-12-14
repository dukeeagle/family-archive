# Linked family articles

Use a biography for one person and a [chapter](data.md#sources-biographies-and-chapters) for a shared event. Give the event one full account. Link to it from the people who took part.

The archive already links the first unambiguous full name and the first mention of each [Wikipedia topic](research.md#wikipedia-and-internal-links). For a nickname, namesake or exact phrase, use these shortcuts in a biography or chapter paragraph.

| Example in the fictional archive | Destination |
| --- | --- |
| `[my cousin Robin](person:robin)` | Robin’s profile, by ID |
| `[the clock](story:the-ferry)` | A chapter in this archive |
| `[the Sound](wiki:Puget Sound)` | The [Puget Sound article](https://en.wikipedia.org/wiki/Puget_Sound) and a local preview |
| `[“Set the kitchen clock by the ferry.”](scan:postcard.png)` | The scan in the image viewer |

Use `[quoted words](source:key)` for a source with a public URL. A scan or source link also adds its citation to the paragraph. For an offline record, cite its key in the usual source list. Keep headings and summaries plain.

A chapter that explicitly links a person appears on that person’s page. A biography that links a chapter adds it to the profile’s family stories. Use `people` on the chapter for additional participants.

## Wikipedia

Choose an unambiguous topic key. For Portland, Oregon, use the exact article title `Portland, Oregon`. Use `[Portland](wiki:Oregon port)` with a topic key of `Oregon port` if another Portland appears in the same archive. Leave ambiguous words out of the global aliases.

Run `bun run build` to check local targets. After reviewing the public titles, run `bun run wiki:check` to request those Wikipedia pages. Open each article and check the actual person, location or institution. A working URL alone can still lead to the wrong subject.

Try the [fictional article](http://127.0.0.1:49373/#story/the-ferry) with `bun run demo`. Hover over Seattle, open the quoted postcard and follow Mae’s name back to her profile.

[Article skill](../.claude/skills/family-articles/SKILL.md) · [Writing examples](writing.md) · [Local art](../prompts/art.md)
