// Mobile menu
const nav = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-btn');
menuBtn.addEventListener('click', () => {
  const open = nav.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
document.querySelectorAll('.mobile-menu a').forEach(a =>
  a.addEventListener('click', () => nav.classList.remove('open'))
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

// Stacked cards: shrink + dim the cards underneath as the next one slides over
const cards = [...document.querySelectorAll('.stack-card')];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

function onScroll() {
  const vh = innerHeight;
  if (!reduce) {
    cards.forEach((card, i) => {
      const next = cards[i + 1];
      if (!next) return;
      const cr = card.getBoundingClientRect();
      const nr = next.getBoundingClientRect();
      // progress 0 → 1 as the next card travels up to cover this one
      const p = Math.min(Math.max(1 - (nr.top - cr.top) / cr.height, 0), 1);
      card.style.transform = `scale(${1 - p * 0.08})`;
      card.style.filter = `brightness(${1 - p * 0.6})`;
    });
  }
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

// Holy Sai Journal: a 12-page newspaper that opens like a book (page-flip library, same as the honours book).
// Click the right page / swipe left / → to turn forward, the left page / swipe right / ← to go back.
// Photos open in the lightbox instead of turning the page. On phones it shows one page at a time.
const npStage = document.getElementById('paper');
const npBook = document.getElementById('np-book');
document.querySelectorAll('.paper-date').forEach(el => {
  el.textContent = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
});
if (npStage && npBook && window.St) {
  const wrap = npStage.parentElement;
  const DESIGN_W = 460, DESIGN_H = 644;
  const avail = wrap.clientWidth - 8;
  const portrait = avail < 2 * 300;                       // too narrow for a readable two-page spread
  const pw = Math.round(Math.min(DESIGN_W, portrait ? avail : avail / 2));
  const ph = Math.round(pw * DESIGN_H / DESIGN_W);
  npStage.style.setProperty('--pw', pw + 'px');
  npStage.style.setProperty('--ph', ph + 'px');
  npStage.style.setProperty('--s', (pw / DESIGN_W).toFixed(4));
  npStage.classList.toggle('is-portrait', portrait);

  const flip = new St.PageFlip(npBook, {
    width: pw, height: ph, size: 'fixed',
    showCover: true, usePortrait: portrait,
    flippingTime: 1000, maxShadowOpacity: 0.5, drawShadow: true,
    useMouseEvents: false, mobileScrollSupport: false,
  });
  flip.loadFromHTML(npBook.querySelectorAll('.np-pg'));

  const count = flip.getPageCount();
  const where = wrap.querySelector('.np-where');
  const closeBtn = wrap.querySelector('.np-close');
  const prevBtn = wrap.querySelector('.np-prev'), nextBtn = wrap.querySelector('.np-next');
  const tabs = [...wrap.querySelectorAll('.np-tabs [data-goto]')];
  const sections = tabs.map(b => +b.dataset.goto);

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
  flip.on('flip', e => sync(e.data));
  flip.on('changeState', e => {
    if (e.data === 'flipping' && flip.getCurrentPageIndex() === 0) npStage.classList.remove('is-closed');
  });

  const ready = () => flip.getState() === 'read';
  const next = () => { if (ready() && flip.getCurrentPageIndex() < count - 1) { npStage.classList.remove('is-closed'); flip.flipNext('bottom'); } };
  const prev = () => { if (ready() && flip.getCurrentPageIndex() > 0) { npStage.classList.remove('is-back'); flip.flipPrev('bottom'); } };
  const goTo = i => {
    if (!ready() || i === flip.getCurrentPageIndex()) return;
    npStage.classList.remove('is-closed', 'is-back');
    flip.flip(i, 'top');
  };

  prevBtn.addEventListener('click', prev);
  nextBtn.addEventListener('click', next);
  closeBtn.addEventListener('click', () => goTo(0));
  tabs.forEach(b => b.addEventListener('click', () => goTo(+b.dataset.goto)));
  npBook.querySelectorAll('.np-contents [data-goto]').forEach(b =>
    b.addEventListener('click', e => { e.stopPropagation(); goTo(+b.dataset.goto); }));

  // photos open the lightbox (each story pages through its own photos) and don't turn the page
  npBook.querySelectorAll('.np-story').forEach(story => {
    const imgs = [...story.querySelectorAll('img[data-zoom]')];
    imgs.forEach((img, i) => {
      img.tabIndex = 0; img.setAttribute('role', 'button');
      img.addEventListener('click', e => { e.stopPropagation(); openLightbox(imgs, i); });
      img.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); openLightbox(imgs, i); }
      });
    });
  });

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
    if (Date.now() - swipedAt < 500) return;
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
  sync(0);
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
