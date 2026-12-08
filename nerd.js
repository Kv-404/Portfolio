/* KV — "for nerds" side of each project card: how it works, the file tree, one piece of real code.
   Code is copied from the public repos (trimmed a little), except Aayam ID, which has no repo. */
window.KV_NERD = {
  'aayam-id': {
    repo: null,
    diagram: String.raw`HR uploads staff list ──► match by PAN ──► ID lands on the holder's phone
                                                    │
new employer asks to check ──► holder says yes ─────┤  (sensitive details open for 7 days)
                                                    │
person leaves ──► HR writes exit record ──► SHA-256 seal ──► holder sees it, can flag it`,
    how: [
      ['No repo yet', 'Aayam ID is a pitch for an HR conference. This is how it would be built, not code that runs.'],
      ['Two locks', 'basic details open with the ID serial and date of birth. Salary, reviews and exit reasons need the holder to tap yes, and close again after 7 days.'],
      ['Seals', 'every exit record is hashed when HR signs it. Change one character later and the fingerprint no longer matches, so edits show.'],
      ['Consent', 'shaped around India’s DPDP Act: purpose-bound, time-boxed, and the holder can see every check.'],
    ],
    tree: null,
    code: {
      file: 'sketch.js', note: 'a sketch of the seal, not from a repo',
      src: String.raw`// Seal an exit record so any later edit shows.
async function seal(record) {
  const text = JSON.stringify(record, Object.keys(record).sort());
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest('SHA-256', bytes);
  return [...new Uint8Array(hash)]
    .map(b => b.toString(16).padStart(2, '0')).join('');
}

// Later: does the record still match its seal?
const ok = (await seal(record)) === record.seal;`,
    },
  },

  foyer: {
    repo: 'https://github.com/Kv-404/Foyer',
    diagram: String.raw`new tab ──► newtab.html ──► core.js boots only the panels you turned on
                 │
                 ├─ search.js     classify(): url · localhost · ip · search
                 ├─ weather.js    Open-Meteo, no key
                 ├─ news.js       RSS / Atom feeds ──► one merged list
                 └─ monitors.js   status pages + your sites ──► edge lights

settings ──► chrome.storage.local      (no Foyer server, nothing leaves)`,
    how: [
      ['No build step', 'plain HTML, CSS and JS files loaded in order. About 8,400 lines, zero dependencies.'],
      ['Search stays local', 'anything that looks like a URL, localhost or an IP is never sent to the suggestion endpoint.'],
      ['Manifest V3', 'a background service worker runs the site blocker; the page itself is just newtab.html.'],
      ['No keys', 'weather, news and status all use open endpoints. Ask AI opens your own signed-in tab.'],
    ],
    tree: String.raw`Foyer/
├── manifest.json
├── newtab.html
├── blocked.html
├── css/
│   ├── base.css
│   ├── search.css
│   ├── weather.css
│   └── … 5 more
└── js/
    ├── core.js
    ├── search.js
    ├── weather.js
    ├── news.js
    ├── monitors.js
    ├── focus.js
    ├── background.js
    └── … 11 more`,
    code: {
      file: 'js/search.js', note: 'is it a URL or a search?',
      src: String.raw`/* → { kind: "url", url, display, ambiguous } | { kind: "search" } */
function classify(v) {
  // ":3000" opens localhost:3000
  let m = /^:(\d{1,5})([/?#]\S*)?$/.exec(v);
  if (m) {
    if (+m[1] < 1 || +m[1] > 65535) return { kind: "search" };
    return urlResult("http://localhost:" + m[1] + (m[2] || ""), false);
  }
  if (/\s/.test(v)) return { kind: "search" };
  if (/^https?:\/\//i.test(v)) return urlResult(v, false);
  m = /^([^/?#:@\\[\]]+|\[[0-9a-f:.]+\])(?::(\d{1,5}))?([/?#]\S*)?$/i.exec(v);
  if (!m) return { kind: "search" };
  // … then hostKind() decides: local, ip, a real TLD, or just words
}`,
    },
  },

  aayam: {
    repo: 'https://github.com/Kv-404/Aayam',
    diagram: String.raw`Google Sheet ──xlsx──► sync job (GitHub Actions) ──► D1 ──► Worker (/api) ──► phone / laptop
 (one per batch)        download · parse · diff        prebuilt     one row lookup,
                        archive · prebuild replies     replies      ETag / 304
                        · send push alerts`,
    how: [
      ['The Worker never parses', 'reading one sheet takes 150–400 ms of CPU; the free Worker limit is 10 ms. So GitHub Actions parses, and the Worker only looks up a prebuilt reply.'],
      ['~0.3 ms per read', 'one D1 row lookup, then an ETag. An open tab asks about 12 times an hour, and most answers are 304 Not Modified.'],
      ['Quiet syncs', 'when nothing in the sheet changed, a sync writes about 3 rows. Changes become push alerts.'],
      ['₹0 a month', 'Workers Free, D1 Free and GitHub Actions. React + Vite + Tailwind on the front.'],
    ],
    tree: String.raw`Aayam/
├── client/          React + Vite web app
├── mobile/          Expo app
├── server/
│   └── src/
│       ├── edge/    the Worker: read.ts, sync.ts, auth.ts …
│       └── job/     the sync job: pipeline.ts, pushes.ts …
├── shared/          types, calendar, cohorts
├── migrations/      D1 schema, 0001 → 0010
└── wrangler.jsonc`,
    code: {
      file: 'server/src/edge/read.ts', note: 'why most reads cost nothing',
      src: String.raw`function etagMatches(header: string | null, etag: string) {
  if (!header) return false;
  if (header.trim() === "*") return true;
  const bare = etag.replace(/^W\//, "");
  return header.split(",").some((tag) => tag.trim().replace(/^W\//, "") === bare);
}

// Any edit, expiry or exam switch changes the tag, so a 304 never hides it.
const etag = bootstrapEtag(boot.b ?? "", sync?.b ?? "", noticeTag, today);

if (!options.forceRefreshing && etagMatches(ctx.request.headers.get("If-None-Match"), etag)) {
  return new Response(null, { status: 304, headers: { ETag: etag, "Cache-Control": "no-cache" } });
}`,
    },
  },

  'image-to-poem': {
    repo: 'https://github.com/Kv-404/ImagetoPoem',
    diagram: String.raw`photo ──► BLIP (pretrained) ─────────────────────────────► caption ─┐
   │                                                              ├─► my fine-tuned poet ─► 8-line poem
   └────► CLIP (frozen) ─► scale ─► PCA ─► my mood classifier ─► mood ─┘   (LoRA on Qwen2.5-0.5B)`,
    how: [
      ['Mood, from scratch', 'CLIP turns a photo into 512 numbers; scaler → PCA → KNN picks one of 4 moods. 87.5 % in 5-fold cross-validation, on 251 photos I labelled by hand.'],
      ['Poet, fine-tuned', 'LoRA trains 8.8 M of 503 M weights (1.75 %). Six minutes on a MacBook GPU. Poems with exactly 8 lines went from 28 % to 99 %.'],
      ['Best of three', 'it writes 3 poems and a small scorer picks one: rhyme, caption words, mood words, minus penalties.'],
      ['Honest note', 'BLIP, CLIP and the base Qwen model are pretrained. The mood classifier and the LoRA adapter are mine.'],
    ],
    tree: String.raw`ImagetoPoem/
├── app.py              serves the demo site
├── src/
│   ├── caption.py      BLIP
│   ├── features.py     CLIP
│   ├── mood.py         scaler → PCA → KNN
│   ├── poem.py         Qwen + my LoRA
│   ├── poem_metrics.py the scorer
│   └── train_poet.py   …and 9 more
├── models/poet_lora/   adapter weights
├── notebook/           Colab training
└── reports/            loss + eval CSVs`,
    code: {
      file: 'src/poem_metrics.py', note: 'how the best poem is picked',
      src: String.raw`def score_poem(text, caption, mood):
    """All metrics + one weighted total (used to rank candidate poems)."""
    lines = poem_lines(text)
    s = {"lines": line_score(text), "n_lines": len(lines), "rhyme": rhyme_score(text),
         "keyword": keyword_score(text, caption), "mood": mood_score(text, mood)}
    penalty = 0.0
    if len(set(lines)) < len(lines):
        penalty += 0.3                                   # repeated line
    if any(len(l.split()) > 12 for l in lines):
        penalty += 0.2                                   # line too long
    if re.search(r"poem|here's|title|stanza|verse", text.lower()):
        penalty += 0.3                                   # talks about itself
    s["total"] = 0.4 * s["rhyme"] + 0.3 * s["keyword"] + 0.3 * s["mood"] - penalty
    return s`,
    },
  },
};
