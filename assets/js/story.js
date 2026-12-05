// The Mean Green story on the play-for-fun side.
// Chapter 1: the fun board (game.html). The first win opens a comic where Mean Green shows up and the
//   visitor picks how the pink worm answers him. Their answer is saved for Chapter 2.
// Chapter 2: coming soon. The hide-and-seek game built for it is parked in parked/hide-and-seek/
//   (not uploaded); its README says how to bring it back.
// Everything is saved on this device only (localStorage bw_story), never on the server.
import { SFX, audio } from './sfx.js?v=202612052158';

const KEY = 'bw_story';
const PINK = 'assets/img/game/pink-head.webp', GREEN = 'assets/img/game/green-head.webp';

export function story() {
  try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; }
}
export function saveStory(patch) {
  const s = { ...story(), ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch { /* private mode */ }
  return s;
}

// The three answers the pink worm can give, and what each one changes in hide and seek.
// count: how long Mean Green counts before he starts looking (seconds).
export const REPLIES = {
  cheeky: { emoji: '😤', say: 'Catch me if you can!', back: 'Oh, I WILL. And I’m counting FAST.', count: 6 },
  polite: { emoji: '🥺', say: 'Please… I just want to read my book.', back: '…Fine. I’ll count slowly. You get a head start.', count: 12 },
  who: { emoji: '🤨', say: '…Who even are you?', back: 'They call me Mean Green. I eat bookworms who never finish their books.', count: 9 },
};

// Chapter buttons above the fun board.
export function chaptersNav(active) {
  const chap = (n, name, href, isOpen, lockedText) => (isOpen
    ? `<a class="chap${n === active ? ' on' : ''}" href="${href}"${n === active ? ' aria-current="page"' : ''}><small>Chapter ${n}</small><b>${name}</b></a>`
    : `<span class="chap locked"><small>Chapter ${n}</small><b>${lockedText}</b></span>`);
  return `<nav class="chapters" aria-label="Story">
    ${chap(1, 'The climb', 'game.html', true)}
    ${chap(2, '', '', false, 'Coming soon')}
  </nav>`;
}

/* ---------- the comic ---------- */
const wait = ms => new Promise(r => setTimeout(r, ms));
const panelHtml = {
  made: () => `<div class="panel p-made">
      <span class="cap">Square 30. Finally.</span>
      <b class="big30" aria-hidden="true">30</b>
      <img class="c-pink" src="${PINK}" alt=""><i class="sweat" aria-hidden="true"></i><i class="sweat s2" aria-hidden="true"></i>
      <span class="bubble b-pink">Made it…</span></div>`,
  shadow: () => `<div class="panel p-shadow">
      <span class="cap">But something was waiting at the top.</span>
      <img class="c-shadow" src="${GREEN}" alt="">
      <img class="c-pink small" src="${PINK}" alt=""><b class="bang" aria-hidden="true">!</b></div>`,
  close: () => `<div class="panel p-close">
      <img class="c-green huge" src="${GREEN}" alt="">
      <span class="bubble b-green">Climbing away from me? Cute.</span></div>`,
  reply: r => `<div class="panel p-reply">
      <img class="c-pink mid" src="${PINK}" alt="">
      <span class="bubble b-pink">${REPLIES[r].say}</span></div>`,
  back: r => `<div class="panel p-back ${r}">
      <img class="c-green mid" src="${GREEN}" alt="">
      <span class="bubble b-green">${REPLIES[r].back}</span></div>`,
  dare: () => `<div class="panel p-dare">
      <span class="cap">Hide and seek. Tonight. In the library.</span>
      <img class="c-green dare" src="${GREEN}" alt="">
      <b class="chomp-text">If I find you… CHOMP.</b></div>`,
};

// Shows the comic. Resolves when it's closed.
export function showComic() {
  return new Promise(resolve => {
    const wrap = document.createElement('div');
    wrap.className = 'comic-wrap';
    wrap.innerHTML = `<div class="comic" role="dialog" aria-modal="true" aria-labelledby="comic-title">
        <div class="comic-head"><b id="comic-title">Meanwhile, at square 30…</b><button class="comic-x" type="button" aria-label="Close">✕</button></div>
        <div class="panels" id="panels"></div>
        <div class="comic-foot" id="comic-foot"></div>
      </div>`;
    document.body.appendChild(wrap);
    document.documentElement.classList.add('comic-open');
    const panels = wrap.querySelector('#panels'), foot = wrap.querySelector('#comic-foot');
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      wrap.classList.add('bye');
      document.documentElement.classList.remove('comic-open');
      setTimeout(() => { wrap.remove(); resolve(); }, 250);
    };
    wrap.querySelector('.comic-x').addEventListener('click', close);
    addEventListener('keydown', function esc(e) { if (e.key === 'Escape') { removeEventListener('keydown', esc); close(); } });
    const add = async (html, sound, pause = 1500) => {
      if (closed) return;
      panels.insertAdjacentHTML('beforeend', html);
      const p = panels.lastElementChild;
      p.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      sound?.();
      await wait(pause);
    };

    (async () => {
      audio();
      await add(panelHtml.made(), SFX.pop, 1500);
      await add(panelHtml.shadow(), SFX.dun, 1700);
      await add(panelHtml.close(), SFX.slither, 900);
      if (closed) return;
      foot.innerHTML = `<p class="comic-ask">What do you say?</p>
        <div class="comic-choices">${Object.entries(REPLIES).map(([k, r]) =>
          `<button class="btn alt" type="button" data-reply="${k}"><span aria-hidden="true">${r.emoji}</span> ${r.say}</button>`).join('')}</div>`;
      foot.querySelector('button').focus({ preventScroll: true });
      foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const reply = await new Promise(res => foot.addEventListener('click', e => {
        const b = e.target.closest('[data-reply]'); if (b) res(b.dataset.reply);
      }));
      saveStory({ reply });
      foot.innerHTML = '';
      await add(panelHtml.reply(reply), SFX.pop, 1400);
      await add(panelHtml.back(reply), reply === 'cheeky' ? SFX.chomp : SFX.slither, 2000);
      await add(panelHtml.dare(), SFX.dun, 900);
      if (closed) return;
      foot.innerHTML = `<p class="comic-ask">To be continued… Chapter 2 is coming soon.</p>
        <div class="comic-choices"><a class="btn green" href="https://instagram.com/bookwormera_" target="_blank" rel="noopener">Follow @bookwormera_</a>
        <button class="btn alt" type="button" data-later>Close</button></div>`;
      foot.querySelector('[data-later]').addEventListener('click', close);
      foot.querySelector('a').focus({ preventScroll: true });
      foot.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    })();
  });
}
