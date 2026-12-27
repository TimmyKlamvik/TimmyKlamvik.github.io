# Checkpoint

Where the site is, and what comes next. Update this at the end of every round of work.
The repository is public, so keep private details out of this file.

**Last updated:** 2026-12-27

## The idea

A CV that recruiters explore by running SQL, styled after The Da Vinci Code: a brass
cryptex, wine red, parchment and Vitruvian geometry. It is a theme, not a riddle. Nobody
should ever be stuck, so every table is one tap away and the whole CV is on the page as text.

## Where we are

Round 1, the redesign, is built and waiting for review.

- The query box runs real SQLite in the browser (sql.js), read-only.
- Suggested queries cycle in the box. Run, with nothing typed, uses the one shown.
- A bare table name works, and mistakes get a plain explanation and a working query.
- The cryptex spells the current table. Clicking it opens the next unseen one.
- The full CV sits below as normal HTML, for people in a hurry and for Google.
- Added `sitemap.xml`, `robots.txt`, a canonical link and a share image.

## How it works

| File | What it does |
| --- | --- |
| `index.html` | The page and **all CV content**. Edit content here only. |
| `assets/js/codex.js` | Reads the CV into SQLite, runs queries, draws results, turns the cryptex. |
| `assets/css/codex.css` | All styling. |
| `assets/vendor/sqljs/` | sql.js 1.17.0. |
| `assets/fonts/` | IM Fell English, EB Garamond, Courier Prime. |

There is no build step. In `index.html`, `data-table` marks a table, `data-row` a row and
`data-col` a column. Add a row to the HTML and it can be queried. A new table name can be
at most 10 letters, because the cryptex has 10 rings. The hints are the `suggestions` list
in `codex.js`.

To run it locally: `python3 -m http.server`, then open `http://localhost:8000`.
Opening the file directly will not load the database.

## Decisions

- The Google verification tag and Analytics tag must survive any redesign.
- Raw CV and letter files stay out of the repository unless Timmy says otherwise.
- Skill levels are words plus a 1 to 4 score, replacing the old percentages.

## Next

- [ ] Update content from the current CV and personal letter. It still comes from the old
      site and the 2022 PDF, so nothing after 2022 is included.
- [ ] Replace the downloadable PDF CV.
- [ ] Put the email address back in the contact section.
- [ ] Decide which kind of role the site leads with.
- [ ] Submit `sitemap.xml` in Search Console after the redesign is live.
- [ ] Bring `graphics/data.html` and `graphics/graphics.html` into the new style. The gallery
      links to `images/fulls/02.png`, which is missing.
- [ ] Remove the old template files (Bootstrap, Font Awesome and other plugins).
