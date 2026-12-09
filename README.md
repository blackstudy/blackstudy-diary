# blackstudy-diary

The team's shared diary. One file is one page, one page is one day, and the
counts below are generated from git history — not typed by hand.

Private to the team. Write like the people who will read it are the people
you know, because they are.

## Write a page

1. Copy `TEMPLATE.md` to `entries/YYYY/MM/YYYY-MM-DD-<your-github-username>.md`
   (for example `entries/2026/12/2026-12-09-tarun.md`).
2. Fill the frontmatter (`author`, `date`, `title`) and write.
3. Commit as yourself and push. The README table below updates on its own.

Your git identity is the attribution. See [RULES.md](RULES.md) for the five
rules — the short version: your own pages only, no secrets, no writing about
someone else's life without their say.

## The book so far

<!-- BEGIN:INDEX -->
**1** pages by **1** writer · regenerated on every push · do not edit by hand

| Writer | Pages | Words | Current streak | Longest streak | Last page |
|---|---:|---:|---:|---:|---|
| tarun | 1 | 47 | 1 | 1 | 2026-12-09 |

A streak is consecutive IST days with at least one page — the same rule as the diary streak on the site, so the two numbers never disagree.
<!-- END:INDEX -->

A **page** is one file. A **streak** is consecutive IST days with at least one
page — the same rule the site's diary uses, so the two numbers never disagree.

## Layout

```
blackstudy-diary/
├── entries/
│   └── 2026/12/2026-12-09-tarun.md    one file = one page = one day
├── scripts/stats.mjs                  regenerates the table above
├── TEMPLATE.md                        copy this for a new page
├── RULES.md                           the five rules
└── .github/workflows/stats.yml        runs the script on every push
```
