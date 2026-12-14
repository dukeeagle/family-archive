<img src="assets/banner.png" width="100%" alt="Family Archive">

Clone this repo and run Claude Code or Codex **on your own computer**. Local archives and major genealogy sites sometimes block the data center IPs that cloud sessions use.

Swap in your family’s names, places and approximate dates.

> My name is John Smith. My mom, Louise Tremblay, is French Canadian. She’s from Québec City and was born around 1964. My dad, Alex Smith, is from Duluth, Minnesota, and was born around 1961.
>
> Add my cousins Nina and Sam too. Their dad Ben is my mom’s brother. Show me the tree.
>
> Let’s trace both sides of my family as far back as the records go. Use the [sources in this repo](AGENTS.md#where-to-look) and look for local records wherever my ancestors lived, like parish registers in Québec and old newspapers in Duluth. Show me the evidence for each generation and flag any gaps.

The agent can use [its question tool](AGENTS.md#questions) for follow-ups. Skip any question or stop the interview.

<p><a href="https://igel-family-archive.lukeigel.chatgpt.site/#globe/32/1895/0"><img src="assets/migrations.png" width="50%" alt="Johann’s migration globe with a census entry and timeline"></a><a href="https://igel-family-archive.lukeigel.chatgpt.site/person/johann-nepomuk-igel"><img src="assets/johann-nepomuk-igel.png" width="50%" alt="Johann Nepomuk Igel’s profile with portrait, Wikipedia links and relatives"></a></p>

## Run locally

Install [Bun](https://bun.sh/). For a local copy, run the commands below. To keep your own repo on GitHub, [use the template](https://github.com/dukeeagle/family-archive/generate) and clone your private copy instead.

```sh
git clone https://github.com/dukeeagle/family-archive.git
cd family-archive
bun install
bun run start
```

[Open your tree](http://127.0.0.1:49372/). It starts empty. For a separate fictional example, run `bun run demo` and open [the Paperboat family](http://127.0.0.1:49373/).

Use **[Connection to friends](docs/friends.md)** to check a shared ancestor, compare alternate routes and download a chart. Try [the live example](https://igel-family-archive.lukeigel.chatgpt.site/#friends) or open [the fictional comparison](http://127.0.0.1:49373/#friends) in the demo.

Back up `archive/` and `private/` separately. Git ignores both. The built site includes readable copies of your records and downloads. [Check before sharing](docs/privacy.md).

## Research

> Some were in Iowa. It was like Soljberg

The [1894 Des Moines directory](https://archive.org/details/1894DesMoinesAndPolkCountyIowaCityDirectory/page/n635/mode/1up) lists Cain and Isaac **Sunberg** as peddlers living at the same address.

[More real examples](prompts/README.md) · [Write a biography](docs/writing.md) · [Link an article](docs/articles.md) · [Import a tree](docs/research.md#gedcom-and-ancestry) · [Edit your archive](docs/data.md)

[![Bad Pelican and the Crane family, with citations and a link to Turtle Portage on the globe](assets/bad-pelican.png)](https://igel-family-archive.lukeigel.chatgpt.site/#story/pelican)
