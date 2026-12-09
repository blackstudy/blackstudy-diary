# Rules

Five rules. They exist so the book stays kind, attributable, and readable a
year from now.

## 1. One page, one person, one day

A page is a file: `entries/YYYY/MM/YYYY-MM-DD-<your-github-username>.md`.
One file per author per day. If you need to write twice, write twice in the
same page — the page count is the point.

## 2. Write as yourself

Set `user.name` and `user.email` in git to your real identity before your
first push. The stats script attributes every page to **the account that
pushed it**, taken from git history, not from what the file claims. That is
how "kisne kya likha" stays honest without anyone policing it.

Your frontmatter `author:` must match your GitHub username.

## 3. Only touch your own pages

Never edit or delete another person's page. Not even a typo. If something in
someone else's page bothers you, talk to them — git history keeps every
version anyway, so nothing is ever lost.

Never rewrite history (no `force-push`, no rebase of shared branches). The
receipts are the feature.

## 4. What does not belong here

- Secrets: passwords, tokens, OTPs, private keys — ever.
- Private information about someone else: their messages, their details,
  their day, told without their consent.
- Content meant to hurt, harass, or humiliate anyone.

This repo is private to the team, but "private" is not "unaccountable".

## 5. Generated sections are generated

The tables inside `<!-- BEGIN:INDEX -->` / `<!-- END:INDEX -->` in the README
are written by `scripts/stats.mjs` and refreshed by CI on every push. Do not
edit them by hand — your edit will be overwritten, and the diff will only
create confusion.

---

Break a rule and the consequence is a conversation, not a bot. The system
keeps the books; the team keeps the trust.
