# Decide what travels

[Interview about boundaries](../prompts/32-boundaries.md) · [Field guide](data.md) · [Hand off a copy](../prompts/36-handoff.md)

The local server listens on 127.0.0.1. No account or cloud database is involved. A coding assistant may send its conversation and the files it reads to its provider. Use the browser or an offline editor for material you want to keep off hosted services.

| Location | Who can read it |
| --- | --- |
| `archive/` | Local working files. Assume everything in the archive data can appear in a site or download. |
| `private/` | Local originals, notes, permissions, imports and key. Keep private even in a private fork. |
| `dist/` | Anyone with the site files. The ordinary pages, source index, coordinates, images and downloads are readable. |
| `dist/sealed/` | Encrypted family collection, accessible to anyone with the key and the encrypted files. |
| `example/`, `demo-dist/` | Fictional material only. Never use these folders for your own records. |

Ignoring a directory in Git does not encrypt it. Check backups, folder sharing, assistants, devices and Git tracking independently. Save a protected backup outside the clone before replacing or removing it.

## Optional family files

Keep originals in `private/originals/`. Choose a simple filename for each item. Create `private/files.json`. The example below shows the structure. Replace the file with your own and delete optional fields you do not need.

```json
{
  "files": [
    {"file":"photo.jpg","title":"A family gathering","group":"Photographs","caption":"Labels supplied by the owner","faces":[{"name":"Person A","x":20,"y":40,"size":150}]}
  ],
  "homes": [
    {"name":"Person A","date":"Year or range","address":"Private address","note":"Source and uncertainty"}
  ]
}
```

Face coordinates are a square in original image pixels from the top left. Use human-confirmed labels. For text and PDF files omit faces. The family viewer can display originals and download copies.

```sh
npm run build
npm run seal
npm run preview
```

The first seal creates `private/family-link.txt`. Keep it out of version control, logs, screenshots, assistant chats and the site itself. Use that local link in your browser. The viewer removes the fragment and locks on navigation. It also accepts a pasted key. Test a wrong key and the lock button. Reuse the same link file for subsequent seals. Back it up securely.

Sealing adds encrypted copies of the listed files and index using AES-256-GCM. Anything you separately added to the ordinary archive remains readable. Rebuilding, starting the editor or saving a new answer replaces the site output. Seal again before serving a family edition. The demo never reads this collection.

## Before sharing

1. Agree on the audience. Review consent, minors, birthday precision, street addresses, contact information, private correspondence, image metadata, file names, search results, download tables and both trees. Remove sensitive items from the ordinary input, then rebuild. Check the resulting files directly.
2. Serve only `dist/` from a dedicated HTTPS origin at the domain root. Route `/person/*` to `/index.html`. Never expose the local editor, repository root, archive, original documents or key. Search-engine directives do not control access. Use a host with actual access controls if the ordinary pages should be private.
3. A local link points at your own computer. For a hosted collection, set `SITE_ORIGIN` to that HTTPS origin on the first seal or change only the origin in the saved link using a private editor. Keep the key fragment intact. Only grant access to people you intend. A forwarded link still works. Replacing the key cannot recall existing copies.
4. Test an anonymous visit and an authorized visit separately. Check a direct profile link and a download. Share only after approval. A recipient should receive the reading copy or the site URL, never an entire working checkout with secrets.
