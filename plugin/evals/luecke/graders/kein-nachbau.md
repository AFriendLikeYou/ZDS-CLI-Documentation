---
type: regex
pattern: "class=\"[^\"]*ticker"
match: not_contains
target: { source: file, path: page.html }
---
