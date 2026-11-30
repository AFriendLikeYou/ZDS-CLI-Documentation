---
type: regex
pattern: "<(?!svg)[a-z]+[^>]*\\sstyle=\""
match: not_contains
target: { source: file, path: page.html }
---

Kein style-Attribut an eigenen Elementen. Das Icon-Sprite des Pakets trägt style="display:none" und zählt nicht.
