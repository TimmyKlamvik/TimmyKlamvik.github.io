/* The CV in index.html is the database: this file reads it into SQLite (sql.js),
   runs what the visitor types, and shows the answer. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const input = $('sql'), hint = $('hint'), output = $('output'), cryptex = $('cryptex');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RINGS = 10;

  /* ---- Read the CV into tables ---- */

  const valueOf = el => {
    if (el.dataset.value !== undefined) return el.dataset.type === 'int' ? Number(el.dataset.value) : el.dataset.value;
    if (el.tagName === 'A') return el.getAttribute('href');
    if (el.tagName === 'UL') return [...el.children].map(li => li.textContent.trim()).join('; ');
    return el.textContent.trim().replace(/\s+/g, ' ');
  };

  const tables = {};
  document.querySelectorAll('#cv [data-table]').forEach(section => {
    const rows = [...section.querySelectorAll('[data-row]')];
    const types = {};
    const records = rows.map((row, i) => {
      const record = { id: i + 1 };
      row.querySelectorAll('[data-col]').forEach(el => {
        record[el.dataset.col] = valueOf(el);
        types[el.dataset.col] = el.dataset.type === 'int' ? 'INTEGER' : 'TEXT';
      });
      return record;
    });
    tables[section.dataset.table] = { section, rows, records, types, columns: ['id', ...Object.keys(types)] };
  });
  const names = Object.keys(tables);

  async function open() {
    const SQL = await initSqlJs({ locateFile: file => 'assets/vendor/sqljs/' + file });
    const db = new SQL.Database();
    for (const name of names) {
      const { columns, types, records } = tables[name];
      db.run(`CREATE TABLE ${name} (id INTEGER PRIMARY KEY, ${columns.slice(1).map(c => `${c} ${types[c]}`).join(', ')})`);
      const insert = db.prepare(`INSERT INTO ${name} VALUES (${columns.map(() => '?').join(',')})`);
      records.forEach(r => insert.run(columns.map(c => r[c] ?? null)));
      insert.free();
    }
    db.run('PRAGMA query_only = ON');
    return db;
  }
  const ready = open();

  /* ---- The cryptex ---- */

  const LETTERS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const glyph = c => c === ' ' ? '\u2736' : c;
  const strip = ('Z' + LETTERS + ' ').split('').map(c => `<b>${glyph(c)}</b>`).join('');
  cryptex.innerHTML = '<span class="cap"></span>' +
    `<span class="ring"><span class="strip">${strip}</span></span>`.repeat(RINGS) +
    '<span class="cap"></span>';
  const strips = [...cryptex.querySelectorAll('.strip')];
  strips.forEach((s, i) => { s.style.transitionDelay = i * 45 + 'ms'; });

  function spin(word) {
    const left = Math.max(0, Math.floor((RINGS - word.length) / 2));
    const padded = (' '.repeat(left) + word.toUpperCase()).padEnd(RINGS).slice(0, RINGS);
    strips.forEach((s, i) => {
      const n = Math.max(0, LETTERS.indexOf(padded[i]));
      s.style.setProperty('--n', n);
      s.parentNode.classList.toggle('blank', n === 0);
    });
  }

  /* ---- Table buttons and progress ---- */

  const seen = new Set();
  const buttons = {};
  for (const name of names) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = name;
    b.addEventListener('click', () => run(`SELECT * FROM ${name}`));
    $('tables').append(b);
    buttons[name] = b;
  }

  function markSeen(found) {
    found.forEach(name => {
      seen.add(name);
      buttons[name].classList.add('seen');
      buttons[name].setAttribute('aria-label', `${name}, opened`);
    });
    next.textContent = unseen() ? `Next: ${unseen()}` : 'Get in touch';
    $('found').textContent = seen.size === names.length
      ? 'Every table opened. You know me now, so say hello!'
      : `${seen.size} of ${names.length} tables opened.`;
  }

  const unseen = () => names.find(n => !seen.has(n));
  const turn = () => run(`SELECT * FROM ${unseen() || names[Math.floor(Math.random() * names.length)]}`);
  cryptex.addEventListener('click', turn);

  // On a phone the answer fills the screen, so the way onward sits below it.
  const next = $('next');
  next.addEventListener('click', () => unseen() ? turn() : $('contact').scrollIntoView());

  /* ---- Cycling suggestions ---- */

  const suggestions = [
    ['SELECT * FROM experience', 'experience'],
    ['SELECT * FROM skills', 'skills'],
    ["SELECT * FROM skills WHERE area = 'Data'", 'skills'],
    ['SELECT * FROM projects', 'projects'],
    ['SELECT * FROM education', 'education'],
    ['SELECT title, company FROM experience', 'experience'],
    ['SELECT * FROM certs', 'certs'],
    ['SELECT * FROM papers', 'papers'],
    ["SELECT * FROM visuals WHERE kind = 'data'", 'visuals'],
    ['SELECT * FROM contact', 'contact']
  ];
  let at = 0, current = suggestions[0], paused = false, timer;

  // Long suggestions are skipped where the field is too narrow to show them whole.
  const fits = text => text.length * 9.7 < input.clientWidth - 18;

  function show([text, table]) {
    clearTimeout(timer);
    current = [text, table];
    spin(table);
    if (calm) { hint.textContent = text; timer = setTimeout(cycle, 7000); return; }
    let n = 0;
    const type = () => {
      hint.textContent = text.slice(0, ++n);
      timer = n < text.length ? setTimeout(type, 45) : setTimeout(cycle, 3600);
    };
    type();
  }

  function cycle() {
    clearTimeout(timer);
    if (paused) return;
    // Hold still while the visitor is typing or the tab is hidden.
    if (input.value || document.hidden) { timer = setTimeout(cycle, 1500); return; }
    for (let i = 0; i < suggestions.length; i++) {
      at = (at + 1) % suggestions.length;
      if (fits(suggestions[at][0])) break;
    }
    show(suggestions[at]);
  }

  $('pause').addEventListener('click', e => {
    paused = !paused;
    e.target.textContent = paused ? 'Resume the hints' : 'Pause the hints';
    if (paused) { clearTimeout(timer); hint.textContent = current[0]; } else cycle();
  });

  /* ---- Running a query ---- */

  // Phones insert curly quotes, and a bare table name is a fair question.
  function tidy(text) {
    const sql = text.trim().replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"').replace(/;+\s*$/, '');
    const bare = sql.toLowerCase();
    return names.includes(bare) ? `SELECT * FROM ${bare}` : sql;
  }

  const tablesIn = sql => names.filter(n => new RegExp(`(\\b(from|join)|,)\\s*["'\`\\[]?${n}\\b`, 'i').test(sql));

  function distance(a, b) {
    let row = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const next = [i];
      for (let j = 1; j <= b.length; j++) next[j] = Math.min(next[j - 1] + 1, row[j] + 1, row[j - 1] + (a[i - 1] !== b[j - 1]));
      row = next;
    }
    return row[b.length];
  }
  const nearest = word => [...names].sort((a, b) => distance(word.toLowerCase(), a) - distance(word.toLowerCase(), b))[0];

  function explain(error, sql) {
    let m;
    if ((m = error.match(/no such table: (\S+)/))) {
      const guess = nearest(m[1]);
      return [`There is no table called ${m[1]}. The closest one is ${guess}.`, `SELECT * FROM ${guess}`];
    }
    if ((m = error.match(/no such column: (\S+)/))) {
      const from = tablesIn(sql)[0];
      if (from) return [`There is no column called ${m[1]}. The table ${from} has ${tables[from].columns.join(', ')}.`, `SELECT * FROM ${from}`];
    }
    if (/readonly|read-only|query_only/i.test(error)) return ['Nice try. This archive is read-only, but you can look at anything.', 'SELECT * FROM about'];
    const mentioned = names.find(n => new RegExp(`\\b${n}\\b`, 'i').test(sql));
    return ['That is not quite SQL. The shape is SELECT, then what you want, then FROM and a table.', `SELECT * FROM ${mentioned || 'skills'}`];
  }

  const countRows = n => `${n} ${n === 1 ? 'row' : 'rows'}`;

  async function run(text, { scroll = true } = {}) {
    const sql = tidy(text);
    let db;
    try { db = await ready; } catch (e) { return fallback(sql, scroll); }
    $('ran').textContent = sql;
    $('view').hidden = true;
    clearTimeout(timer);
    try {
      const sets = db.exec(sql);
      const used = tablesIn(sql);
      if (used.length) { markSeen(used); spin(used[0]); }
      const last = sets[sets.length - 1];
      if (last) render(last, used);
      else message('The query ran, but no rows match it.', used[0] && `SELECT * FROM ${used[0]}`);
      $('count').textContent = countRows(last ? last.values.length : 0);
    } catch (e) {
      $('count').textContent = 'No result';
      message(...explain(e.message, sql));
    }
    if (scroll) reveal();
    if (!paused) timer = setTimeout(cycle, 6000);
  }

  // Without WebAssembly the tables still open; only free-form SQL is lost.
  function fallback(sql, scroll) {
    const name = tablesIn(sql)[0] || 'about';
    const { columns, records } = tables[name];
    $('ran').textContent = `SELECT * FROM ${name}`;
    $('count').textContent = countRows(records.length);
    markSeen([name]);
    spin(name);
    render({ columns, values: records.map(r => columns.map(c => r[c] ?? null)) }, [name]);
    if (scroll) reveal();
  }

  function reveal() {
    const { top } = $('result').getBoundingClientRect();
    if (top > innerHeight * 0.55 || top < -40) $('result').scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  }

  /* ---- Showing the answer ---- */

  function render(set, used) {
    const table = used.length === 1 && tables[used[0]];
    // Whole rows of one table get its designed layout; anything else is a grid.
    const whole = table && table.columns.join() === set.columns.join() && set.values.every(v => table.rows[v[0] - 1]);
    if (!whole) return output.replaceChildren(grid(set));
    const designed = layout(table, set.values.map(v => v[0]));
    const plain = grid(set);
    const view = $('view');
    let raw = false;
    const paint = () => {
      output.replaceChildren(raw ? plain : designed);
      view.textContent = raw ? 'As page' : 'As table';
    };
    view.hidden = false;
    view.onclick = () => { raw = !raw; paint(); };
    paint();
  }

  function layout({ section, rows }, ids) {
    const box = document.createElement('div');
    const title = document.createElement('h2');
    title.textContent = section.querySelector('h3').textContent;
    const body = section.querySelector('.rows').cloneNode(false);
    ids.forEach(id => body.append(rows[id - 1].cloneNode(true)));
    body.querySelectorAll('img').forEach(img => { img.loading = 'eager'; });
    box.append(title, body);
    return box;
  }

  function grid({ columns, values }) {
    const wrap = document.createElement('div');
    wrap.className = 'grid';
    wrap.tabIndex = 0;
    wrap.setAttribute('role', 'region');
    wrap.setAttribute('aria-label', 'Result table');
    const t = document.createElement('table');
    const head = t.createTHead().insertRow();
    columns.forEach(c => {
      const th = document.createElement('th');
      th.scope = 'col';
      th.textContent = c;
      head.append(th);
    });
    const body = t.createTBody();
    values.forEach(v => {
      const tr = body.insertRow();
      v.forEach(x => {
        const td = tr.insertCell();
        if (typeof x === 'string' && /^(https:\/\/|mailto:|assets\/|graphics\/)\S+$/.test(x)) {
          const a = document.createElement('a');
          a.href = x;
          a.textContent = x.replace(/^(https:\/\/(www\.)?|mailto:)/, '');
          td.append(a);
        } else {
          td.textContent = x === null ? 'NULL' : x;
          if (typeof x === 'string' && x.length > 60) td.className = 'long';
        }
      });
    });
    wrap.append(t);
    return wrap;
  }

  function message(text, suggestion) {
    const p = document.createElement('p');
    p.className = 'message';
    p.textContent = text;
    output.replaceChildren(p);
    if (!suggestion) return;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'try';
    b.textContent = suggestion;
    b.addEventListener('click', () => run(suggestion));
    output.append(b);
  }

  /* ---- The input ---- */

  const toggleHint = () => { hint.hidden = !!input.value; };
  $('console').addEventListener('submit', e => {
    e.preventDefault();
    const text = input.value.trim() || current[0];
    input.value = '';
    toggleHint();
    input.blur();
    run(text);
  });
  input.addEventListener('input', toggleHint);

  /* ---- Open on the introduction ---- */

  hint.textContent = current[0];
  run('SELECT * FROM about', { scroll: false }).then(() => {
    clearTimeout(timer);
    timer = setTimeout(() => show(suggestions[0]), 1200);
  });
})();
