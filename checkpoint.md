# Checkpoint

Where the site is, and what comes next. Update this at the end of every round of work.
The repository is public, so keep private details out of this file.

**Last updated:** 2026-12-27

## The idea

A CV that recruiters explore by running SQL. Old parchment and ink, with a sleek modern layout
and one small nod to Leonardo: the circle and square around the portrait. It is a theme, not a
riddle. Nobody should ever be stuck, so every table is one tap away and the full CV is on the
page as text.

## Where we are

Round 3 is built and waiting for review, in the same pull request as round 1.

- Round 1: the query box (real SQLite, read-only), cycling suggestions, plain explanations
  for mistakes, the full CV as normal HTML, `sitemap.xml` and `robots.txt`.
- Round 2: all content now follows the April 2026 CV, translated to English. Skills are a plain
  list. New `projects` table for apps. A "Next" button under each answer, so a phone visitor can
  tap through everything.
- Round 3: parchment and ink restyle. The cryptex and the red and gold are gone, and the full
  CV folds away under the answer to keep the page short.

## How it works

| File | What it does |
| --- | --- |
| `index.html` | The page and **all CV content**. Edit content here only. |
| `assets/js/codex.js` | Reads the CV into SQLite, runs queries, draws results. |
| `assets/css/codex.css` | All styling. |
| `assets/vendor/sqljs/` | sql.js 1.17.0. |
| `assets/fonts/` | IM Fell English, Instrument Sans, Geist Mono. |

There is no build step. In `index.html`, `data-table` marks a table, `data-row` a row and
`data-col` a column. Add a row to the HTML and it can be queried. The hints are the `suggestions` list
in `codex.js`.

To run it locally: `python3 -m http.server`, then open `http://localhost:8000`.
Opening the file directly will not load the database.

## Decisions

- The Google verification tag and Analytics tag must survive any redesign.
- Raw CV and letter files stay out of the repository unless Timmy says otherwise.
- No cryptex, and no red and gold. The page should never feel busy.
- Family details stay off the page.
- Skills are never ranked or scored.
- The site stays broad: data, IT and communication. Gothenburg first, open to work elsewhere.
- Phones come first. Check every change at 360 px wide.
- The page is in English for now, although the CV is in Swedish.

## Next

- [ ] Add apps to `projects`: name, what it does, what it is made with, link.
- [ ] Contact: decide on the email address. The page has only LinkedIn and GitHub.
- [ ] Decide on a new PDF CV. The page no longer links to the 2022 one, but the old file is still
      in `assets/downloads/`.
- [ ] Decide whether to offer the page in Swedish too.
- [ ] Submit `sitemap.xml` in Search Console after the redesign is live.
- [ ] Bring `graphics/data.html` and `graphics/graphics.html` into the new style. The gallery
      links to `images/fulls/02.png`, which is missing.
- [ ] Remove the old template files (Bootstrap, Font Awesome and other plugins).
