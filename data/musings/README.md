# Publishing a musing

Add a `.md` file in this folder and add its title and filename to `index.json`.
For example, a first entry could be:

```json
[
  { "title": "On taking the long way", "file": "the-long-way.md" }
]
```

The reader uses the manifest order. Markdown links and images can use paths
relative to the Markdown file. Raw HTML is not rendered.

The browser renderer in `vendor/` is markdown-it 15.2.1 (MIT).
