# Privacy and sharing

The editor listens on `127.0.0.1`. A hosted coding assistant can receive your messages and files it reads. Use the local editor for details you want to keep offline.

| Folder | Contents |
| --- | --- |
| `archive/` | Your working copy. Assume every entry can appear on the site or in a download. |
| `private/` | Originals, sensitive dates, addresses, permissions, raw imports and the family key. |
| `dist/` | Built pages, search data, images and downloads. Only `dist/sealed/` is encrypted. |
| `example/`, `demo-dist/` | Fictional demo. |

Git ignores your archive and private files. Protect and back them up separately.

Keep [friend comparisons](friends.md) under `private/friends/`. Anyone viewing the local `bun run friends` server can read those reports. The JSON downloads, PNGs and printouts are unencrypted.

## Optional family files

Store originals in `private/originals/` and list them in `private/files.json`.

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

For [encrypted charts](friends.md#share-selected-charts-with-family), add a `comparisons` array of approved filenames from `private/friends/`. Omit it to exclude all comparisons. Review the full contents of each file, including notes and citations, before sealing. Everyone with the family key can read them.

Face labels are optional. Use confirmed names and square crops in original pixels from the top left.

```sh
bun run build
bun run seal
bun run preview
```

Sealing encrypts the listed files and index with AES-256-GCM. Open the link in `private/family-link.txt`. Anyone with that link can unlock the collection. Back it up securely. Keep it out of Git, logs, screenshots and assistant chats.

Each build, editor start or biography save replaces `dist/`. Seal again afterward. Remove any sensitive duplicates from the ordinary archive.

## Before sharing

1. Get permission. Check living people, minors, exact dates, addresses, filenames, metadata, search results and downloads, including both GEDCOMs.
2. Serve only `dist/` at the root of a dedicated HTTPS origin. Route `/person/*` to `/index.html`. Use access controls for private pages. Never expose the editor or working checkout.
3. Set `SITE_ORIGIN` on the first seal for a hosted link. To move hosts, change just the origin in the saved link. Keep the key fragment intact.
4. Test signed-out access, a profile URL, downloads, a wrong key, unlocking and locking. A forwarded key still works. Changing it cannot recall earlier copies.
