<img src="assets/banner.png" width="100%" alt="Family Archive">

Clone this repo and open it in Claude Code or Codex. Use your own names, places and approximate dates.

> My name is John Smith. My mom, Louise Tremblay, is French Canadian. She’s from Québec City and was born around 1964. My dad, Alex Smith, is from Duluth, Minnesota, and was born around 1961.
>
> Add my cousins Nina and Sam too. Their dad Ben is my mom’s brother. Show me the tree.

The agent builds your tree first. If it needs a detail, it can use [its question tool](AGENTS.md#questions). Skip any question or stop the interview.

<p><a href="https://igel-family-archive.lukeigel.chatgpt.site/#globe/32/1895/0"><img src="assets/migrations.png" width="50%" alt="Johann’s migration globe with a census entry and timeline"></a><a href="https://igel-family-archive.lukeigel.chatgpt.site/person/johann-nepomuk-igel"><img src="assets/johann-nepomuk-igel.png" width="50%" alt="Johann Nepomuk Igel’s profile with portrait, Wikipedia links and FamilySearch records"></a></p>

## Run locally

Install [Bun](https://bun.sh/). For a local copy, run the commands below. To keep your own repo on GitHub, [use the template](https://github.com/dukeeagle/family-archive/generate) and clone your private copy instead.

```sh
git clone https://github.com/dukeeagle/family-archive.git
cd family-archive
bun install
bun run start
```

[Open your tree](http://127.0.0.1:49372/). It starts empty. For a separate fictional example, run `bun run demo` and open [the Paperboat family](http://127.0.0.1:49373/).

Back up `archive/` and `private/` separately. Git ignores both. The built site includes readable copies of your records and downloads. [Check before sharing](docs/privacy.md).

## Research

> Some were in Iowa. It was like Soljberg

The [1894 Des Moines directory](https://archive.org/details/1894DesMoinesAndPolkCountyIowaCityDirectory/page/n635/mode/1up) lists Cain and Isaac **Sunberg** as peddlers living at the same address.

[More real examples](prompts/README.md) · [Sources for your agent](AGENTS.md#where-to-look) · [Import a tree](docs/research.md#gedcom-and-ancestry) · [Edit your archive](docs/data.md)

[![Example story with a period illustration, linked relatives and a census page](assets/bad-pelican.png)](https://igel-family-archive.lukeigel.chatgpt.site/#story/pelican)
