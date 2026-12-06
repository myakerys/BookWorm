// The Mean Green story on the play-for-fun side.
// Chapter 1: the fun board (game.html). The pink worm climbs the hill to a book lying at the top (square 30).
//   The first win opens a comic: something huge rises behind the hill, Mean Green claims the hill and the book,
//   the pink worm says "Womp womp." and runs off with the book, and he ends with "I WILL find you." Where he looks
//   (the library, because a bookworm would hide there) is kept for Chapter 2, so the comic doesn't spoil it.
// Chapter 2: coming soon. The hide-and-seek game built for it is parked in parked/hide-and-seek/
//   (not uploaded); its README says how to bring it back.
// Everything is saved on this device only (localStorage bw_story), never on the server.
import { SFX, audio, loadClip, soundOn, setSound } from './sfx.js?v=202612062101';
import { flipBook } from './flip.js?v=202612062101';

const KEY = 'bw_story';
// The comic shows the worms peeking in. The pink worm is half body, like on the homepage: head and neck, the neck running
// off a side edge. Mean Green is (almost) all head, rising from the bottom edge, so he looks bigger and scarier.
// (His full-body art has pen lines across one lens, so the comic uses the head art.)
const PINK = 'assets/img/brand/worm-head.webp', GREEN = 'assets/img/game/green-head.webp';

export function story() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function saveStory(patch) {
  const s = { ...story(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  return s;
}

// The comic no longer asks the visitor for an answer: the pink worm just says "Womp womp." and runs off with the book.
// It saves reply 'womp' so the comic shows only once. The parked Chapter 2 reads REPLIES[reply].count (how many
// seconds Mean Green counts) and falls back to 'who' for an answer it doesn't know.
export const REPLIES = { cheeky: { count: 6 }, polite: { count: 12 }, who: { count: 9 } };

// Chapter buttons above the fun board, plus a mini book that opens the comic (game.js listens for clicks on [data-comic]).
// The book is always there, but locked (greyed, with a padlock) until the first win on the fun board shows the comic.
export function chaptersNav(active) {
  const chap = (n, name, href, isOpen, lockedText) => (isOpen
    ? `<a class="chap${n === active ? ' on' : ''}" href="${href}"${n === active ? ' aria-current="page"' : ''}><small>Chapter ${n}</small><b>${name}</b></a>`
    : `<span class="chap locked"><small>Chapter ${n}</small><b>${lockedText}</b></span>`);
  return `<nav class="chapters" aria-label="Story">
    ${chap(1, 'The climb', 'game.html', true)}
    ${chap(2, '', '', false, 'Coming soon')}
    ${story().reply
    ? `<button class="chap-comic" type="button" data-comic aria-label="Read the comic again" title="Read the comic again">${BOOK}</button>`
    : `<button class="chap-comic locked" type="button" data-comic="locked" aria-label="Comic locked: win at least once to unlock it" title="Win at least once to unlock the comic">${BOOK}<svg class="lock" viewBox="0 0 20 24" aria-hidden="true"><path d="M5 11V7a5 5 0 0 1 10 0v4" fill="none" stroke="#4a1d24" stroke-width="3"/><rect x="1.5" y="10" width="17" height="12.5" rx="3" fill="#f3e27a" stroke="#4a1d24" stroke-width="2.5"/><circle cx="10" cy="16" r="1.8" fill="#4a1d24"/></svg></button>`}
  </nav>`;
}

/* ---------- the comic ---------- */
// speaker icon for the comic's mute button: sound waves when on, a cross when muted
const SND_ICON = on => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/>${on
    ? '<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>'
    : '<path d="m16 9.5 5 5M21 9.5l-5 5"/>'}</svg>`;
const wait = ms => new Promise(r => setTimeout(r, ms));
// Seven panels, the last one a full-width finale. Scenery inside them: the hill top is .hill (the board's grass) and the heads peek up from behind it;
// skies, sunburst rays, zoom lines and starbursts are CSS backgrounds; .sfx is the big sound-effect lettering.
const sfx = (text, cls = '') => `<b class="sfx ${cls}" aria-hidden="true" data-noi18n>${text}</b>`;
const hill = '<i class="hill" aria-hidden="true"></i>';
const BOOK = `<svg class="book-svg" viewBox="0 0 124 74" aria-hidden="true">
    <path d="M3 16v52c22-6 45-6 59 4 14-10 37-10 59-4V16" fill="#c2455a" stroke="#4a1d24" stroke-width="4" stroke-linejoin="round"/>
    <path d="M62 15C47 5 25 5 8 11v51c17-6 39-6 54 4zM62 15c15-10 37-10 54-4v51c-17-6-39-6-54 4z" fill="#fffaf0" stroke="#4a1d24" stroke-width="4" stroke-linejoin="round"/>
    <path d="M17 24c12-4 25-4 36 1M17 34c12-4 25-4 36 1M17 44c12-4 25-4 36 1M71 25c11-5 24-5 36-1M71 35c11-5 24-5 36-1M71 45c11-5 24-5 36-1" stroke="#d3b8ae" stroke-width="3" fill="none" stroke-linecap="round"/>
  </svg>`;
const panelHtml = {
  made: () => `<div class="panel p-made">
      <span class="cap">Square 30. The air is thin up here.</span>
      <img class="c-pink" src="${PINK}" alt="">${hill}<i class="sweat" aria-hidden="true"></i>
      <i class="flag" aria-hidden="true"></i>
      <span class="book glow">${BOOK}<i class="spark" aria-hidden="true">✦</i><i class="spark s2" aria-hidden="true">✦</i></span>
      <span class="bubble b-pink">Oh. A book. On a hill. Normal.</span></div>`,
  shadow: () => `<div class="panel p-shadow">
      <span class="cap">Something had been living in the hill. For years.</span>
      <img class="c-shadow" src="${GREEN}" alt=""><img class="c-pink" src="${PINK}" alt="">${hill}
      <span class="book">${BOOK}</span>
      <b class="bang" aria-hidden="true">!</b>${sfx('gulp…', 'sfx-gulp')}</div>`,
  close: () => `<div class="panel p-close">
      <img class="c-green" src="${GREEN}" alt="">
      <span class="bubble b-green">This hill was promised to me 3,000 years ago. The book too.</span>${sfx('slurp…', 'sfx-hiss')}</div>`,
  plea: () => `<div class="panel p-reply"><i class="burst" aria-hidden="true"></i>
      <img class="c-pink" src="${PINK}" alt="">
      <span class="bubble b-pink">Come on, let me read it. It’s just 67 pages.</span></div>`,
  claim: () => `<div class="panel p-claim">
      <img class="c-green" src="${GREEN}" alt="">
      <span class="bubble b-green">No—</span></div>`,
  // "Womp womp." types out, then the pink worm farts itself off the left edge with the book
  run: () => `<div class="panel p-run">
      <span class="runner"><img class="c-pink" src="${PINK}" alt=""><span class="book">${BOOK}</span></span>${hill}
      <span class="bubble b-pink">Womp womp.</span>
      <i class="gas" aria-hidden="true"><i class="stink"></i><i class="stink s2"></i></i>${sfx('PFFFT', 'sfx-pfft')}</div>`,
  // the finale spans the whole row: Mean Green rises, gets mad (shakes, GRRR), then the threat slams in (see THREAT_AT)
  last: () => `<div class="panel p-last"><i class="moon" aria-hidden="true"></i>${hill}
      <img class="c-green" src="${GREEN}" alt="">${sfx('GRRR', 'sfx-grr')}
      <b class="threat">I WILL find you.</b></div>`,
};
// in-panel timing, matched by the animation delays in site.css (.p-last)
const THREAT_AT = 1300;

// Types out a panel's caption and speech bubble, one letter at a time with a typewriter click. Every letter is in
// place from the start (just invisible), so the bubble keeps its size while it types. The text is read after the
// language layer has translated it. Stops (and shows the rest) if the comic is closed or replayed.
const SLOW = '.,!?—…';
async function typeIn(panel, live) {
  for (const box of panel.querySelectorAll('.cap, .bubble')) {
    if (box.classList.contains('bubble')) { await wait(250); box.classList.add('show'); await wait(330); }   // the bubble pops in, then types
    else await wait(250);
    const text = box.textContent.trim();
    box.textContent = '';
    const letters = [...text].map(ch => { const s = document.createElement('span'); s.className = 'tw'; s.textContent = ch; box.append(s); return s; });
    for (const [i, s] of letters.entries()) {
      if (!live()) { letters.forEach(x => x.classList.add('on')); return; }
      s.classList.add('on');
      const ch = s.textContent;
      if (ch.trim()) SFX.type();
      await wait(SLOW.includes(ch) && i < letters.length - 1 ? 220 : 55);
    }
  }
}

// The comic is a little book, the same on phones and computers: a cover (just the pink worm's head, no title, since the
// book holds every chapter), then one page per chapter. Chapter 1 is the whole comic on one comic-book page (2:3,
// sized to fit the screen); the page after it is Chapter 2, "Coming soon". Pages are turned by dragging, see flip.js.
// Shows the comic. Resolves when it's closed.
export function showComic() {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'comic-wrap';
    wrap.innerHTML = `<div class="cbook" role="dialog" aria-modal="true" aria-label="Bookworm comic" tabindex="-1">
        <button class="comic-x" type="button" aria-label="Close">✕</button>
        <button class="comic-snd" type="button"></button>
        <div class="leaves">
          <section class="leaf cover" data-leaf="cover"><img src="assets/img/game/pink-head.webp" alt=""></section>
          <section class="leaf page" data-leaf="ch1">
            <div class="panels"></div>
            <footer class="pg-foot"><span class="page-btns" hidden><button class="btn alt" type="button" data-replay>↻ Replay</button></span></footer>
          </section>
          <section class="leaf page ch2" data-leaf="ch2">
            <small>Chapter 2</small><b class="ch2-title">Coming soon</b>
            <div class="panel p-soon"><i class="moon" aria-hidden="true"></i>${hill}<img class="c-shadow" src="${GREEN}" alt="">${sfx('sniff… sniff…', 'sfx-sniff')}</div>
            <p class="ch2-text">He’s still looking. Follow us so you don’t miss it.</p>
            <span class="page-btns">
              <a class="btn green" href="https://instagram.com/bookwormera_" target="_blank" rel="noopener">Follow @bookwormera_</a>
              <button class="btn alt" type="button" data-replay>↻ Replay</button>
              <button class="btn alt" type="button" data-close>Close</button></span>
          </section>
          <button class="turn-btn" type="button" aria-label="Turn the page">↷</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add('comic-open');
    const $ = s => wrap.querySelector(s);
    const panels = $('.panels'), done = $('.pg-foot .page-btns');
    let closed = false, run = 0, started = false, finished = false;
    const close = () => {
      if (closed) return; closed = true;
      book.stop();
      removeEventListener('sound:change', paintSnd);
      wrap.classList.add('bye');
      document.documentElement.classList.remove('comic-open');
      removeEventListener('keydown', keys);
      setTimeout(() => { wrap.remove(); resolve(); }, 250);
    };

    // Plays the comic from the top (Replay starts it again; an older run stops as soon as it notices).
    const play = async () => {
      const id = ++run, live = () => !closed && id === run;
      // Each panel pops in, then its caption and speech bubble type out letter by letter with a typewriter click,
      // then it waits `pause` ms more so there's time to read before the next panel.
      const add = async (html, sound, pause) => {
        if (!live()) return;
        panels.insertAdjacentHTML('beforeend', html);
        sound?.();
        await typeIn(panels.lastElementChild, live);
        await wait(pause);
      };
      panels.innerHTML = ''; done.hidden = true; finished = false; book.rest();
      await wait(400);
      await add(panelHtml.made(), SFX.pop, 1300);
      await add(panelHtml.shadow(), SFX.dun, 1500);
      await add(panelHtml.close(), SFX.slither, 1600);
      await add(panelHtml.plea(), SFX.pop, 1400);
      await add(panelHtml.claim(), SFX.dun, 300);   // cut off mid-sentence: the worm dips before he can finish
      if (!live()) return;
      saveStory({ reply: 'womp' });   // marks the comic as seen (game.js only shows it once)
      await add(panelHtml.run(), SFX.pop, 700);
      if (live()) { panels.querySelector('.p-run').classList.add('go'); SFX.fart(); }   // it farts itself off the panel: dash, cloud and sound together
      await wait(1600);
      await add(panelHtml.last(), SFX.slither, THREAT_AT);
      if (live()) SFX.grunt();        // the angry grunt with "I WILL find you."
      await wait(1200);
      if (!live()) return;
      finished = true; done.hidden = false;
      book.rest();   // now the corner turns up: Chapter 2 is on the next page
    };

    const book = flipBook($('.leaves'), [...wrap.querySelectorAll('.leaf')], {
      hard: true,   // the cover is a hardcover: tap it and it swings open (only the pages inside curl)
      hint: i => i === 1 && finished,
      onTurn: () => SFX.page(),
      onChange: i => {
        if (i === 1 && !started) { started = true; play(); }   // the comic starts once the cover is open
        if (i === 2) $('.ch2 a').focus({ preventScroll: true });
      },
    });
    $('.comic-x').addEventListener('click', close);
    $('[data-close]').addEventListener('click', close);
    // keyboard: the arrow keys turn the pages; the hidden corner button too (it ignores taps, pages are dragged)
    $('.turn-btn').addEventListener('click', e => { if (e.detail === 0) book.next(); });
    function keys(e) {
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight') book.next();
      else if (e.key === 'ArrowLeft') book.prev();
    }
    addEventListener('keydown', keys);
    wrap.querySelectorAll('[data-replay]').forEach(b => b.addEventListener('click', async () => {
      if (book.page === 2) await book.prev();
      play();
    }));

    // mute / unmute, like a video: shared with the sound button on the board
    const snd = $('.comic-snd');
    function paintSnd() {
      snd.innerHTML = `${SND_ICON(soundOn())}<span class="sr">${soundOn() ? 'Turn sound off' : 'Turn sound on'}</span>`;
      snd.classList.toggle('off', !soundOn());
    }
    paintSnd();
    addEventListener('sound:change', paintSnd);
    snd.addEventListener('click', () => { setSound(!soundOn()); if (soundOn()) { audio(); SFX.pop(); } });

    audio();   // (plays even with an iPhone on silent: see sfx.js)
    loadClip('fart'); loadClip('angry');   // fetch the recorded sounds now so they play right on cue
    $('.cbook').focus({ preventScroll: true });
  });
}
