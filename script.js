// Mobile menu
const nav = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-btn');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
  menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
});
document.querySelectorAll('.mobile-menu a').forEach(a =>
  a.addEventListener('click', () => {
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', false);
    menuBtn.setAttribute('aria-label', 'Open menu');
  })
);

// Contact form ("Let's get Connected"): name, email and phone are required. Problems are listed in the
// error box and marked on each field; a valid form opens the visitor's email app, filled in and addressed.
const cform = document.getElementById('connect-form');
if (cform) {
  const errBox = cform.querySelector('.cf-errors'), done = cform.querySelector('.cf-done');
  const val = n => (cform.elements[n].value || '').trim();
  const rules = [
    ['name',  v => !v ? 'The name field is required.' : ''],
    ['email', v => !v ? 'The email field is required.'
                  : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Please enter a valid email address.' : ''],
    ['phone', v => !v ? 'The phone field is required.'
                  : !/^\+?[\d\s\-()]{7,20}$/.test(v) || v.replace(/\D/g, '').length < 7 ? 'Please enter a valid phone number.' : ''],
  ];
  const check = (only) => {
    const errors = [];
    rules.forEach(([n, rule]) => {
      const msg = rule(val(n));
      if (!only || only === n) {
        cform.querySelector(`[data-field="${n}"]`).classList.toggle('has-error', !!msg);
        cform.elements[n].setAttribute('aria-invalid', !!msg);
      }
      if (msg) errors.push([n, msg]);
    });
    return errors;
  };
  const showErrors = errors => {
    errBox.hidden = !errors.length;
    errBox.innerHTML = '';
    errors.forEach(([, msg]) => { const p = document.createElement('p'); p.textContent = msg; errBox.appendChild(p); });
  };

  cform.addEventListener('submit', e => {
    e.preventDefault();
    done.hidden = true;
    const errors = check();
    showErrors(errors);
    if (errors.length) { cform.elements[errors[0][0]].focus(); return; }
    const subject = `Website enquiry from ${val('name')}`;
    const body = [
      'Dear Dr. Prem Shankar,', '',
      val('message') || '(no message)', '',
      `Name: ${val('name')}`, `Email: ${val('email')}`, `Phone: ${val('phone')}`,
    ].join('\n');
    done.hidden = false;
    location.href = `${cform.getAttribute('action')}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
  // once someone has tried to send, re-check each field as they fix it
  ['name', 'email', 'phone'].forEach(n => cform.elements[n].addEventListener('input', () => {
    if (errBox.hidden) return;
    showErrors(check(n));
  }));
}

// Reveal on scroll
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.15 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Count-up stats
const countIO = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (!e.isIntersecting) return;
    const el = e.target, end = +el.dataset.count, suffix = el.dataset.suffix || '';
    const start = performance.now(), dur = 1400;
    const tick = t => {
      const p = Math.min((t - start) / dur, 1);
      el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    countIO.unobserve(el);
  });
}, { threshold: 0.5 });
document.querySelectorAll('[data-count]').forEach(el => countIO.observe(el));

// About: split words for scroll-highlight
const words = document.querySelector('.words');
if (words) {
  words.innerHTML = words.textContent.trim().split(/\s+/).map(w => `<span>${w}</span>`).join(' ');
}
const wordSpans = words ? [...words.querySelectorAll('span')] : [];

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScroll() {
  const vh = innerHeight;
  if (wordSpans.length) {
    const r = words.getBoundingClientRect();
    const p = Math.min(Math.max((vh * 0.9 - r.top) / (r.height + vh * 0.4), 0), 1);
    const n = Math.round(p * wordSpans.length);
    wordSpans.forEach((s, i) => s.classList.toggle('on', i < n || reduce));
  }
}
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', onScroll);
onScroll();

// Roles: a gallery hall you walk through. The section is taller than the screen and its inner
// .hg-pin is sticky, so scrolling through it turns the ring of frames one frame per "step".
// Scroll, drag sideways, use the arrows or the arrow keys to walk; click the lit frame to look closer.
(() => {
  const sec = document.querySelector('.journey.hg');
  if (!sec) return;
  const view = sec.querySelector('.hg-view');
  const ring = sec.querySelector('.hg-ring');
  const frames = [...sec.querySelectorAll('.hg-f')];
  const items = JSON.parse(sec.dataset.items);          // [number, category, title, organisation, place]
  const now = sec.querySelector('.hg-now');
  const arrows = [...sec.querySelectorAll('.hg-arrows button')];
  const N = frames.length, STEP = 24;                    // STEP must match --step in style.css
  let act = -1, closer = false, drag = null, moved = 0, liveT = 0;

  const span = () => sec.offsetHeight - innerHeight;     // scroll distance the section is pinned for
  const posOf = () => {                                  // 0 … N-1: which frame we are standing in front of
    const sp = span();
    return Math.max(0, Math.min(1, sp > 0 ? -sec.getBoundingClientRect().top / sp : 0)) * (N - 1);
  };
  const radius = () => innerWidth <= 860 ? 600 : Math.max(600, Math.min(1100, innerWidth * .6));  // mirrors --R

  const setCloser = on => { closer = on; sec.classList.toggle('closer', on); upd(); };

  function upd() {
    const pos = posOf(), R = radius(), P = R * 1.1;
    const z = P - R * .3 + (closer ? R * .4 : 0);
    ring.style.transform = `translateZ(${z.toFixed(1)}px) rotateY(${(pos * STEP).toFixed(3)}deg)`;
    const k = Math.round(pos);
    if (k !== act) {
      act = k;
      const v = items[k];
      frames.forEach((f, i) => { f.classList.toggle('on', i === k); f.tabIndex = i === k ? 0 : -1; });
      now.querySelector('.hg-k b').textContent = v[0];
      now.querySelector('h3').textContent = v[2];
      now.querySelector('p').textContent = v[3];
      const tags = now.querySelector('.hg-tags');
      tags.innerHTML = '';
      [v[1], v[4]].filter(Boolean).forEach(t => {
        const e = document.createElement('span');
        e.textContent = t;
        tags.appendChild(e);
      });
      now.classList.remove('swap'); now.offsetWidth; now.classList.add('swap');   // restart the text animation
      arrows[0].disabled = k === 0;
      arrows[1].disabled = k === N - 1;
    }
    if (closer && Math.abs(pos - act) > .35) setCloser(false);   // walking on steps back from the picture
  }

  const goTo = k => {
    k = Math.max(0, Math.min(N - 1, k));
    const top = sec.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top + span() * k / (N - 1), behavior: reduce ? 'auto' : 'smooth' });
  };

  addEventListener('scroll', () => {
    sec.classList.add('live');                           // no CSS easing while the page itself is moving
    clearTimeout(liveT);
    liveT = setTimeout(() => sec.classList.remove('live'), 140);
    upd();
  }, { passive: true });
  addEventListener('resize', upd);
  upd();

  // which frame (if any) is under the pointer; the nearest one wins where frames overlap
  const pick = e => {
    let best = null, bd = 9;
    frames.forEach((f, i) => {
      const d = Math.abs(i - posOf());
      if (d > 2.4) return;
      const r = f.querySelector('.hg-pic').getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom && d < bd) { bd = d; best = i; }
    });
    return best;
  };

  view.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: scrollY }; moved = 0; });
  addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX - drag.x;
    moved = Math.max(moved, Math.abs(dx));
    if (moved > 6) {
      sec.classList.add('drag');
      const per = span() / (N - 1) / (radius() * .37);   // page pixels scrolled per pixel dragged
      scrollTo({ top: drag.y - dx * per, behavior: 'instant' });
    }
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    sec.classList.remove('drag');
    if (moved > 6) goTo(Math.round(posOf()));            // settle on the nearest frame
  };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);
  view.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse' && !drag) sec.classList.toggle('pt', pick(e) !== null);
  });
  view.addEventListener('click', e => {
    if (moved > 6) { moved = 0; return; }                // that was a drag, not a click
    const k = pick(e);
    if (k === null) { if (closer) setCloser(false); return; }
    if (k !== act) goTo(k); else setCloser(!closer);
  });
  arrows.forEach(b => b.addEventListener('click', () => { setCloser(false); goTo(act + (+b.dataset.d)); }));
  frames.forEach(f => f.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); goTo(act + 1); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); goTo(act - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setCloser(!closer); }
    else if (e.key === 'Escape') setCloser(false);
  }));
})();

// Media wall: every print opens in the lightbox. Real prints are focusable buttons;
// each row is then duplicated (hidden from screen readers and Tab) for a seamless loop.
const prints = [...document.querySelectorAll('.wall .print')];
prints.forEach((p, i) => {
  const img = p.querySelector('img');
  img.alt = p.querySelector('figcaption').textContent;
  p.dataset.i = i;
  p.tabIndex = 0;
  p.setAttribute('role', 'button');
  p.setAttribute('aria-label', 'Open photo: ' + img.alt);
});
// rows glide to their end and back — no duplicated copies, so each photo is on the page exactly once.
// Distance = how much of the row is hidden; speed stays a gentle ~24px/s whatever the screen size.
const setDrift = () => document.querySelectorAll('.wall .track').forEach((track, i) => {
  const shift = Math.max(0, track.scrollWidth - track.parentElement.clientWidth);
  track.style.setProperty('--shift', shift + 'px');
  track.style.animationDuration = Math.max(20, Math.round(shift / (i % 2 ? 20 : 24))) + 's';
});
setDrift();
addEventListener('resize', setDrift);

// Lightbox: shows any list of images — the whole wall, or one newspaper story's photos.
const lb = document.getElementById('lightbox');
let openLightbox = () => {};
if (lb) {
  const lbImg = lb.querySelector('img'), lbCap = lb.querySelector('figcaption'), lbCount = lb.querySelector('.lb-count');
  let items = [], cur = 0;
  const show = i => {
    cur = (i + items.length) % items.length;
    const src = items[cur];
    lbImg.src = src.currentSrc || src.src; lbImg.alt = src.alt;
    lbCap.textContent = src.alt;
    lbCount.textContent = `${cur + 1} / ${items.length}`;
  };
  openLightbox = (list, i) => { items = list; show(i); if (!lb.open) lb.showModal(); };

  const wallImgs = prints.map(p => p.querySelector('img'));
  const wall = document.querySelector('.wall');
  if (wall) {
    wall.addEventListener('click', e => {
      const p = e.target.closest('.print');
      if (p) openLightbox(wallImgs, +p.dataset.i);
    });
    wall.addEventListener('keydown', e => {
      const p = e.target.closest('.print');
      if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); openLightbox(wallImgs, +p.dataset.i); }
    });
  }
  lb.querySelector('.lb-prev').addEventListener('click', () => show(cur - 1));
  lb.querySelector('.lb-next').addEventListener('click', () => show(cur + 1));
  lb.querySelector('.lb-close').addEventListener('click', () => lb.close());
  lb.addEventListener('click', e => { if (e.target === lb) lb.close(); }); // click the dark backdrop
  lb.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') show(cur - 1);
    else if (e.key === 'ArrowRight') show(cur + 1);
  });
  // swipe between photos on touch screens
  let tx = 0;
  lb.addEventListener('touchstart', e => { tx = e.changedTouches[0].clientX; }, { passive: true });
  lb.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - tx;
    if (Math.abs(dx) > 50) show(cur + (dx < 0 ? 1 : -1));
  }, { passive: true });
}

// "Believe · Build · Become" journal: a 12-page newspaper that opens like a book (page-flip library, same as the honours book).
// Click the right page / swipe left / → to turn forward, the left page / swipe right / ← to go back.
// Photos open in the lightbox instead of turning the page. On phones it shows one page at a time.
const npStage = document.getElementById('paper');
document.querySelectorAll('.paper-date').forEach(el => {
  el.textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
});
if (npStage && document.getElementById('np-book') && window.St) {
  const wrap = npStage.parentElement;
  const DESIGN_W = 460, DESIGN_H = 644;
  const pagesHTML = document.getElementById('np-book').innerHTML;   // untouched pages, to rebuild the book from
  const where = wrap.querySelector('.np-where');
  const closeBtn = wrap.querySelector('.np-close');
  const prevBtn = wrap.querySelector('.np-prev'), nextBtn = wrap.querySelector('.np-next');
  const tabs = [...wrap.querySelectorAll('.np-tabs [data-goto]')];
  const sections = tabs.map(b => +b.dataset.goto);

  // The book is sized once when it is built, so it is rebuilt whenever the space for it changes
  // (rotating a phone, resizing the window): one page on narrow screens, a two-page spread otherwise.
  let flip = null, count = 0, portrait = false, pw = 0;

  const measure = () => {
    const avail = wrap.clientWidth - 8;
    const port = avail < 2 * 300;                         // too narrow for a readable two-page spread
    return { port, pw: Math.round(Math.min(DESIGN_W, port ? avail : avail / 2)) };
  };

  const label = i => {
    if (i === 0) return 'Front page';
    if (i === count - 1 && !portrait) return `Back page · page ${count}`;
    if (portrait) return `Page ${i + 1} of ${count}`;
    const l = i % 2 ? i : i - 1;                         // left page of the spread
    return `Pages ${l + 1}–${Math.min(l + 2, count)} of ${count}`;
  };
  const sync = i => {
    npStage.classList.toggle('is-closed', i === 0);
    npStage.classList.toggle('is-back', i === count - 1 && !portrait);
    where.textContent = label(i);
    closeBtn.parentElement.hidden = i === 0;
    prevBtn.disabled = i === 0;
    nextBtn.disabled = i >= count - 1;
    let sec = 0;
    sections.forEach((s, k) => { if (i >= s - (portrait ? 0 : 1)) sec = k; });
    tabs.forEach((b, k) => b.setAttribute('aria-current', k === sec));
  };

  const ready = () => flip && flip.getState() === 'read';
  const next = () => { if (ready() && flip.getCurrentPageIndex() < count - 1) { npStage.classList.remove('is-closed'); flip.flipNext('bottom'); } };
  const prev = () => { if (ready() && flip.getCurrentPageIndex() > 0) { npStage.classList.remove('is-back'); flip.flipPrev('bottom'); } };
  const goTo = i => {
    if (!ready() || i === flip.getCurrentPageIndex()) return;
    npStage.classList.remove('is-closed', 'is-back');
    flip.flip(i, 'top');
  };

  function build() {
    const m = measure();
    if (m.pw <= 0) return;                               // no room yet (e.g. the page is hidden); try again on resize
    if (flip && m.pw === pw && m.port === portrait) return;
    const at = flip ? flip.getCurrentPageIndex() : 0;
    if (flip) flip.destroy();                            // also removes the old #np-book element
    npStage.querySelectorAll('.np-book').forEach(el => el.remove());
    const book = document.createElement('div');
    book.className = 'np-book'; book.id = 'np-book';
    book.innerHTML = pagesHTML;
    npStage.prepend(book);

    portrait = m.port; pw = m.pw;
    const ph = Math.round(pw * DESIGN_H / DESIGN_W);
    npStage.style.setProperty('--pw', pw + 'px');
    npStage.style.setProperty('--ph', ph + 'px');
    npStage.style.setProperty('--s', (pw / DESIGN_W).toFixed(4));
    npStage.classList.toggle('is-portrait', portrait);

    flip = new St.PageFlip(book, {
      width: pw, height: ph, size: 'fixed', startPage: at,
      showCover: true, usePortrait: portrait,
      flippingTime: 1000, maxShadowOpacity: 0.5, drawShadow: true,
      useMouseEvents: false, mobileScrollSupport: false,
    });
    flip.loadFromHTML(book.querySelectorAll('.np-pg'));
    count = flip.getPageCount();
    const f = flip;
    f.on('flip', e => sync(e.data));
    f.on('changeState', e => {
      if (e.data === 'flipping' && f.getCurrentPageIndex() === 0) npStage.classList.remove('is-closed');
    });

    book.querySelectorAll('.np-contents [data-goto]').forEach(b =>
      b.addEventListener('click', e => { e.stopPropagation(); goTo(+b.dataset.goto); }));

    // photos open the lightbox (each story pages through its own photos) and don't turn the page
    book.querySelectorAll('.np-story').forEach(story => {
      const imgs = [...story.querySelectorAll('img[data-zoom]')];
      imgs.forEach((img, i) => {
        img.tabIndex = 0; img.setAttribute('role', 'button');
        img.addEventListener('click', e => { e.stopPropagation(); openLightbox(imgs, i); });
        img.addEventListener('keydown', e => {
          if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openLightbox(imgs, i); }
        });
      });
    });
    sync(flip.getCurrentPageIndex());
  }

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  closeBtn.addEventListener('click', () => goTo(0));
  tabs.forEach(b => b.addEventListener('click', () => goTo(+b.dataset.goto)));

  // swipe on touch screens; click the left/right page to turn back/forward
  let sx = 0, sy = 0, swipedAt = 0;
  npStage.addEventListener('touchstart', e => { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
  npStage.addEventListener('touchend', e => {
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    swipedAt = Date.now();
    (dx < 0 ? next : prev)();
  }, { passive: true });
  npStage.addEventListener('click', e => {
    if (!flip || Date.now() - swipedAt < 500) return;
    const i = flip.getCurrentPageIndex();
    if (i === 0) return next();
    if (i === count - 1) return prev();
    const r = npStage.getBoundingClientRect();
    (portrait ? next : (e.clientX < r.left + r.width / 2 ? prev : next))();
  });
  npStage.addEventListener('keydown', e => {
    if (e.target !== npStage) return;                    // keys on a focused photo/button do their own thing
    if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); next(); }
  });

  build();
  let npResizeT = 0;
  addEventListener('resize', () => { clearTimeout(npResizeT); npResizeT = setTimeout(build, 200); });
}

// Card deck (honours): a fanned pile. Drag/swipe the top card aside (or ← → / arrows / dots) and it flies off
// to the back of the pile, revealing the next one. Previous brings the bottom card back on top.
const deck = document.getElementById('deck');
if (deck) {
  const cards = [...deck.querySelectorAll('.dk-card')];
  const wrap = deck.parentElement;
  const dotsEl = wrap.querySelector('.deck-dots');
  const TILTS = ['0deg', '3deg', '-3deg', '5deg', '-5deg', '2deg'];
  let order = cards.map((_, i) => i);                     // order[0] is the card on top
  let busy = false;

  const dots = cards.map((c, i) => {
    const b = document.createElement('button');
    b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-label', c.getAttribute('aria-label'));
    b.addEventListener('click', () => goTo(i));
    dotsEl.appendChild(b);
    return b;
  });

  const render = () => {
    order.forEach((ci, k) => {
      const c = cards[ci];
      c.style.setProperty('--k', Math.min(k, 3));
      c.style.setProperty('--r', k === 0 ? '0deg' : TILTS[k % TILTS.length]);
      c.classList.toggle('is-top', k === 0);
      c.classList.toggle('is-deep', k > 2);
      c.setAttribute('aria-hidden', k !== 0);
    });
    dots.forEach((d, i) => d.setAttribute('aria-selected', i === order[0]));
  };

  // the top card flies off to one side, then goes to the bottom of the pile
  const next = (dir = 'left') => {
    if (busy) return; busy = true;
    const top = cards[order[0]];
    top.style.transform = '';
    top.classList.add(dir === 'left' ? 'fly-left' : 'fly-right');
    setTimeout(() => {
      top.classList.add('no-anim');
      top.classList.remove('fly-left', 'fly-right', 'is-dragging');
      order.push(order.shift());
      render();
      void top.offsetWidth; top.classList.remove('no-anim');
      busy = false;
    }, 430);
  };
  // the bottom card flies back in from the left onto the top
  const prev = () => {
    if (busy) return; busy = true;
    const ci = order.pop(); order.unshift(ci);
    const c = cards[ci];
    c.classList.add('no-anim', 'fly-left');
    void c.offsetWidth;
    c.classList.remove('no-anim', 'fly-left');
    render();
    setTimeout(() => { busy = false; }, 450);
  };
  const goTo = i => {
    if (busy || order[0] === i) return;
    while (order[0] !== i) order.push(order.shift());
    render();
  };

  wrap.querySelector('.deck-next').addEventListener('click', () => next('left'));
  wrap.querySelector('.deck-prev').addEventListener('click', prev);
  deck.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); next('left'); }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  });

  // drag (mouse) or swipe (touch) the top card; far enough = deal it, otherwise it springs back
  let startX = 0, startY = 0, dx = 0, dragging = null;
  deck.addEventListener('pointerdown', e => {
    const top = cards[order[0]];
    if (busy || !top.contains(e.target)) return;
    dragging = top; startX = e.clientX; startY = e.clientY; dx = 0;
    top.classList.add('is-dragging');
    top.setPointerCapture(e.pointerId);
  });
  deck.addEventListener('pointermove', e => {
    if (!dragging) return;
    dx = e.clientX - startX;
    if (Math.abs(e.clientY - startY) > Math.abs(dx) * 1.5 && Math.abs(dx) < 10) return;   // vertical scroll intent
    dragging.style.transform = `translate(${dx}px, ${Math.abs(dx) * .06}px) rotate(${dx / 22}deg)`;
  });
  const endDrag = () => {
    if (!dragging) return;
    const card = dragging; dragging = null;
    card.classList.remove('is-dragging');
    if (Math.abs(dx) > 90) next(dx < 0 ? 'left' : 'right');
    else card.style.transform = '';
  };
  deck.addEventListener('pointerup', endDrag);
  deck.addEventListener('pointercancel', endDrag);

  render();
}
