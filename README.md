<img src="assets/banner.png" width="100%" alt="Family Archive">

# Start with one sentence

> My name is John Smith. My parents are Jo Chen and Alex Smith. Ask me about the house where I grew up.

Open this folder in a coding assistant and tell it something like that. It can put three people in a tree, show you the first page, and ask one question at a time. A nickname is enough to start.

[316 interview questions](prompts/README.md) · [How the assistant works](AGENTS.md) · [Bring an existing tree](prompts/30-import.md) · [Keep it private](docs/privacy.md)

[![Johann Nepomuk Igel’s migration globe centered on Minneapolis in 1895](assets/migrations.png)](https://igel-family-archive.lukeigel.chatgpt.site/#globe/32/1895/0)

*From the public [Igel Family Archive](https://igel-family-archive.lukeigel.chatgpt.site/). Open the globe to follow the records from Württemberg to Minnesota. Your copy starts empty.*

## Make your own

Use [this template](https://github.com/dukeeagle/family-archive/generate) for a **private** copy, or clone it locally with Node.js 20 or newer.

```sh
git clone https://github.com/dukeeagle/family-archive.git
cd family-archive
npm ci
npm start
```

Open [your local archive](http://127.0.0.1:49372/). Paste a sentence like “My name is …, my parents are … and …” into the first field, or enter the names separately. Check them and choose **Create my tree**. On **Home**, pick a question and save your answer directly to your biography. No API key or online account is needed for the local app.

Your working copy lives in `archive/family.json`. To add more relatives, ask your assistant in this folder or follow the [field guide](docs/data.md). The [assistant instructions](AGENTS.md) also work as a starting prompt for tools that need one.

**Nothing publishes automatically.** Keep personal files in the ignored `archive/` and `private/` folders. Back them up separately. The site and its downloads contain readable copies of the data you include. A hosted assistant can receive the material you share with it.

## What would you like to remember?

| Try saying this | Where it leads |
| --- | --- |
| “Ask me about the kitchen, one detail at a time.” | [A walk through a home](prompts/04-home.md) → [a family recipe](prompts/08-food.md) |
| “Let’s work out how my cousin and I are related.” | [Cousins](prompts/06-cousins.md) → [namesakes](prompts/20-namesakes.md) |
| “I have a photo with three names on the back.” | [Read a photograph](prompts/21-photograph.md) → [interview a relative](prompts/16-voice.md) |
| “Put our moves on a map. I’m unsure about one year.” | [A move](prompts/17-moves.md) → [places and evidence](prompts/18-map.md) |
| “Write this in my voice. Link the place names to Wikipedia.” | [Biography](prompts/31-biography.md) → [encyclopedia previews](prompts/27-wikipedia.md) |
| “Two family trees disagree about her birthplace.” | [WikiTree](prompts/28-wikitree.md) → [FamilySearch](prompts/29-familysearch.md) → [conflicting records](prompts/23-conflict.md) |
| “Find a painting of the shore my grandmother knew.” | [Choose art for this family](prompts/37-art.md) → [credit the artist](docs/data.md#art-for-the-home-page-and-chapters) |

## From the Igel Family Archive

### One soldier, three names

In Minnesota, Johann Nepomuk Igel went by John N. Igel. His death index and portrait catalog give a different birth year from the parish register. [Open his profile](https://igel-family-archive.lukeigel.chatgpt.site/person/johann-nepomuk-igel) to compare them, or read [his Civil War story](https://igel-family-archive.lukeigel.chatgpt.site/#story/john).

[![Johann Nepomuk Igel’s portrait, dates, Wikipedia links and FamilySearch comparison](assets/johann-nepomuk-igel.png)](https://igel-family-archive.lukeigel.chatgpt.site/person/johann-nepomuk-igel)

### The path to Bad Pelican

A clerk recorded Nellie under a different name the next year. Her number stayed the same. [Follow the chapter](https://igel-family-archive.lukeigel.chatgpt.site/#story/pelican) from that clue to the scans, citations and disputed links.

[![The path to Bad Pelican, with chapter art, a guide to people and places, and a 1920 record](assets/bad-pelican.png)](https://igel-family-archive.lukeigel.chatgpt.site/#story/pelican)

## Try a separate fictional example

Run `npm run demo` and open [the fictional Paperboat family](http://127.0.0.1:49373/). It has its own directory and port. Its people, interviews and postcard are invented. Nothing from the example enters your tree.

- Trace a branch in the [zoomable tree](http://127.0.0.1:49373/#tree) or [switch viewpoints](http://127.0.0.1:49373/#tree/cousins/robin) to see how someone else is related. [Compare a friend](http://127.0.0.1:49373/#tree/cousins/compare) to draw a possible shared line.
- Read [a first-person biography](http://127.0.0.1:49373/person/rowan). Follow a numbered footnote, hover over a family name or open the Wikipedia article behind a raised **W**.
- Follow [a dated place on the globe](http://127.0.0.1:49373/#globe/rowan/1991/0), compare [addresses](http://127.0.0.1:49373/#homes) and inspect [a postcard in a chapter](http://127.0.0.1:49373/#story/the-ferry).
- Browse [memorials](http://127.0.0.1:49373/#memorials), search with `/`, and download [GEDCOM trees and CSV indexes](http://127.0.0.1:49373/#records). The separate surname indexes start empty.

## Keep going

[Edit profiles, stories and maps](docs/data.md) · [Work with sources and imports](docs/research.md) · [Encrypt family files and prepare a reading copy](docs/privacy.md) · [Map credits](web/map-credits.txt)

`npm run begin` starts a new archive in the terminal. `npm run build` rebuilds the reading copy. `npm run preview` serves the last build without editing it. `npm test` checks the model, exports, and linked guides.
