/* ================= CBD Banking App — interactions ================= */

const phoneEl = document.getElementById('phone');
const quickActionsEl = document.querySelector('.quick-actions');
const versionToggle = document.getElementById('versionToggle');

/* ---------- Version toggle (v1 / v2 / v3) ---------- */

const MOBILE = '(max-width: 640px)';
const isMobile = () => window.matchMedia(MOBILE).matches;

// must match the mobile body padding/gap in style.css
const MOBILE_MARGIN = 12;
const MOBILE_GAP = 12;

function phoneScale() {
  return parseFloat(getComputedStyle(document.documentElement)
    .getPropertyValue('--phone-scale')) || 1;
}

// height the slider and toggle take up either side of the phone on mobile
function stackChromeH() {
  let h = 0;
  for (const el of [document.querySelector('.debug-panel'), versionToggle]) {
    if (el && getComputedStyle(el).display !== 'none') h += el.offsetHeight + MOBILE_GAP;
  }
  return h;
}

// keep the whole phone visible: scale it down to fit, never up.
// Mobile fits the height left over after the slider and toggle so the whole
// stack sits on one screen, and is capped by the width so it can't overflow
// sideways. The phone keeps its 397x859 proportions in both cases.
// Deliberately does NOT reset the scale to 1 before measuring: offsetWidth and
// offsetHeight ignore the transform anyway, and briefly unscaling the phone
// makes the page overflow, which moves innerHeight/innerWidth and skews the
// result. Two passes so the first pass's own layout change can't skew it either.
function fitPhone() {
  for (let pass = 0; pass < 2; pass++) {
    void document.body.offsetHeight; // flush the previous pass before measuring
    let scale;
    if (isMobile()) {
      const availH = window.innerHeight - stackChromeH() - MOBILE_MARGIN * 2;
      const availW = window.innerWidth - MOBILE_MARGIN * 2;
      scale = Math.min(1, availH / phoneEl.offsetHeight, availW / phoneEl.offsetWidth);
    } else {
      scale = Math.min(1, (window.innerHeight - 48) / phoneEl.offsetHeight);
    }
    document.documentElement.style.setProperty('--phone-scale', scale.toFixed(4));
  }
}

/* The toggle keeps its chronological 1-2-3 order, but the designs behind
   slots 1 and 3 are swapped: "Version 1" now shows the full-gradient design
   and "Version 3" the dark navy one. Only this map changes — the CSS layers,
   the internal class names and the Figma frame numbers all keep their
   original meaning, so `.v3` is still the gradient and the unclassed base is
   still dark navy. See the mapping table in CLAUDE.md. */
const DESIGN_FOR_SLOT = { '1': '3', '2': '2', '3': '1' };

function setVersion(slot) {
  const design = DESIGN_FOR_SLOT[slot] || slot;
  document.body.classList.remove('v2', 'v3');
  if (design !== '1') document.body.classList.add('v' + design);
  versionToggle.querySelectorAll('.version-btn').forEach(b =>
    b.classList.toggle('is-active', b.dataset.version === slot));
  if (design === '1') renderBalanceGlow(); // digit glow is the dark design only
  scroller.scrollTop = 0;
  heroGlow.style.opacity = '';
  heroGlowCompact.style.opacity = '';
  fitPhone();
  measureCollapse();
}

versionToggle.addEventListener('click', (e) => {
  const btn = e.target.closest('.version-btn');
  if (btn) setVersion(btn.dataset.version);
});

// mobile browsers fire resize as their chrome slides in and out on scroll,
// which only changes the height — ignore those so the phone doesn't jump
let lastW = window.innerWidth;

window.addEventListener('resize', () => {
  const widthChanged = window.innerWidth !== lastW;
  lastW = window.innerWidth;
  if (isMobile() && !widthChanged) return;
  fitPhone();
  measureCollapse();
});

window.addEventListener('load', () => { fitPhone(); measureCollapse(); });

/* ---------- Collapsing header on scroll (v2 / v3) ----------
   HOMEPAGE V2/V3 SCROLLED (72:1475 / 72:1748) shrink the top block from
   382px to 175px: the quick actions fade out as they rise, and the tall
   centred balance crossfades into a compact row — balance left, pill right.
   Releasing past 40% of the collapse snaps closed, below it snaps open. */

const scroller = document.getElementById('scroller');
const topBlock = document.getElementById('topBlock');
const topBlockInner = document.getElementById('topBlockInner');
const balanceHero = document.getElementById('balanceHero');
const balanceMain = document.getElementById('balanceMain');
const balanceCompact = document.getElementById('balanceCompact');
const qaWrap = document.getElementById('qaWrap');
const heroGlow = document.getElementById('heroGlow');
const heroGlowCompact = document.getElementById('heroGlowCompact');

// height of the balance row once collapsed: Frame 51 in 84:17 (v1),
// Frame 65 in 72:1475 / 72:1748 (v2/v3)
const COMPACT_HERO_V1 = 67;
const COMPACT_HERO_V23 = 63;
const SNAP_AT = 0.4;          // fraction of the collapse that commits it

let heroH = 0;                // natural heights, measured with the collapse reset
let qaH = 0;
let qaGap = 0;
let collapseDist = 0;         // scroll px that take the header fully compact

const clamp01 = (n) => Math.min(1, Math.max(0, n));
const isV1 = () => !document.body.classList.contains('v2') &&
                   !document.body.classList.contains('v3');

let compactHeroH = COMPACT_HERO_V1;

function measureCollapse() {
  // clear whatever applyCollapse last set, so these read the natural sizes
  topBlock.style.height = '';
  balanceHero.style.height = '';
  qaWrap.style.height = '';
  qaWrap.style.marginTop = '';
  compactHeroH = isV1() ? COMPACT_HERO_V1 : COMPACT_HERO_V23;
  heroH = balanceHero.offsetHeight;
  qaH = qaWrap.offsetHeight;
  // v1 puts a 16px gap above the actions; it has to close along with them
  qaGap = qaWrap.offsetTop - balanceHero.offsetTop - heroH;
  collapseDist = qaGap + qaH + (heroH - compactHeroH);
  // freeze the flow space at the expanded height so only the inner box shrinks
  topBlock.style.height = topBlock.offsetHeight + 'px';
  applyCollapse();
}

function applyCollapse() {
  if (!collapseDist) {
    topBlock.style.height = '';
    balanceHero.style.height = '';
    qaWrap.style.height = '';
    qaWrap.style.marginTop = '';
    for (const el of [balanceMain, quickActionsEl, balanceCompact]) {
      el.style.opacity = '';
      el.style.transform = '';
      el.style.pointerEvents = '';
    }
    return;
  }

  const p = clamp01(scroller.scrollTop / collapseDist);

  // quick actions: gone by 2/3 of the travel, lifting as they fade
  qaWrap.style.height = (qaH * (1 - p)) + 'px';
  qaWrap.style.marginTop = (qaGap * (1 - p)) + 'px';
  quickActionsEl.style.opacity = clamp01(1 - p * 1.5);
  quickActionsEl.style.transform = `translateY(${-p * 32}px)`;

  // balance: crossfade the tall centred block into the compact row
  balanceHero.style.height = (heroH - p * (heroH - compactHeroH)) + 'px';
  // the two opacities overlap so they sum to 1 through the middle — fading
  // one fully out before the other starts leaves a blank header at p ≈ 0.5
  balanceMain.style.opacity = clamp01((0.6 - p) / 0.25);
  balanceMain.style.transform = `translateY(${-p * 24}px)`;
  balanceCompact.style.opacity = clamp01((p - 0.35) / 0.25);

  // don't let a faded-out control still take clicks
  balanceMain.style.pointerEvents = p < 0.5 ? '' : 'none';
  quickActionsEl.style.pointerEvents = p < 0.5 ? '' : 'none';
  balanceCompact.style.pointerEvents = p < 0.5 ? 'none' : '';

  // v1's two glows crossfade on the same curve as the balance
  if (isV1()) {
    heroGlow.style.opacity = clamp01((0.6 - p) / 0.25);
    heroGlowCompact.style.opacity = clamp01((p - 0.35) / 0.25);
  }
}

let snapping = false;
let scrollIdle;

// Tweened by hand rather than with scrollTo({behavior:'smooth'}): collapsing
// the header resizes the content mid-flight, which aborts the native animation
// partway and leaves the header stuck half-open.
const SNAP_MS = 320;

function snapHeader() {
  if (snapping || !collapseDist) return;
  const from = scroller.scrollTop;
  // 1px of slack: scrollTop reads back fractionally short of what we set
  // (192.8 for 193), so an exact comparison never sees "already settled"
  // and the snap re-fires every time scrolling stops.
  if (from <= 1 || from >= collapseDist - 1) return;
  const to = from < collapseDist * SNAP_AT ? 0 : collapseDist;

  snapping = true;
  const start = performance.now();
  requestAnimationFrame(function step(now) {
    const t = Math.min(1, (now - start) / SNAP_MS);
    const eased = 1 - Math.pow(1 - t, 3);
    scroller.scrollTop = from + (to - from) * eased;
    if (t < 1) return requestAnimationFrame(step);
    scroller.scrollTop = to; // land exactly, so the guard above holds next time
    snapping = false;
  });
}

scroller.addEventListener('scroll', () => {
  applyCollapse();
  clearTimeout(scrollIdle);
  scrollIdle = setTimeout(snapHeader, 120); // snap once the scroll settles
});

/* ---------- Skeleton placeholders below the cards (v2 / v3) ---------- */

// Frame 67 draws one group; repeated so there's real scroll travel under
// the pinned header once it's collapsed.
const SKELETON_GROUPS = 3;

document.getElementById('skeleton').innerHTML =
  Array.from({ length: SKELETON_GROUPS }, () => `
    <div class="sk-group">
      <div class="sk sk-title"></div>
      <div class="sk sk-line"></div>
      <div class="sk sk-line"></div>
      <div class="sk-row">
        <div class="sk sk-box"></div>
        <div class="sk sk-box"></div>
        <div class="sk sk-box"></div>
      </div>
    </div>`).join('');

/* ---------- Balance glow (digit-coded gradient shapes, v1 only) ----------
   One mountain per digit, coloured left to right. Two variants: the tall
   expanded glow behind the quick actions (72:1912) and the short compact one
   behind the collapsed header (84:49). They differ in profile, canvas and
   apex pitch, so each variant carries its own numbers.

   Each path is written with its apex at x=0 and is symmetric about it, which
   is why the shapes can simply be laid out left to right in digit order:
   Figma mirrors the group horizontally, and a mirror of a symmetric shape
   only reverses the order — it doesn't change the silhouette. */

// Color Codes frame: digit 0-9 → shape color
const DIGIT_COLORS = ['#bbd139', '#a5d253', '#90d26c', '#7cd383', '#69d199',
                      '#58ccad', '#47c8c2', '#32b8d1', '#1b95d4', '#0472d6'];

const GLOW_VARIANTS = {
  glowX: { // expanded — 72:1912
    el: 'heroGlow',
    path: 'M0 60C10.073 220.685 44.019 542.051 99.212 542.051L-99.213 542.051C-44.019 542.051 -10.074 220.685 0 60Z',
    w: 517, h: 602.051, pitch: 49.643, fadeFrom: 60, fadeTo: 542.051,
  },
  glowC: { // compact — 84:49
    el: 'heroGlowCompact',
    path: 'M-2.0855 240.559C-1.4835 238.593 1.4835 238.593 2.0855 240.559C13.7825 278.748 45.3655 343 94.7735 343L-94.7735 343C-45.3655 343 -13.7825 278.748 -2.0855 240.559Z',
    w: 517, h: 403, pitch: 51.863, fadeFrom: 240.559, fadeTo: 343,
  },
};

const GLOW_BLUR = 30;

function renderGlow(id, spec, digits) {
  const host = document.getElementById(spec.el);

  // same digit count: just re-color the existing shapes so the
  // CSS fill transition fades between colors
  const existing = host.querySelectorAll('.glow-shape');
  if (existing.length === digits.length) {
    existing.forEach((p, i) => p.setAttribute('fill', DIGIT_COLORS[digits[i]]));
    return;
  }

  const firstApex = spec.w / 2 - (digits.length - 1) * spec.pitch / 2;

  const shapes = digits.map((d, i) => `
    <g transform="translate(${firstApex + i * spec.pitch}, 0)" filter="url(#${id}Blur)">
      <path class="glow-shape" d="${spec.path}" fill="${DIGIT_COLORS[d]}"/>
      <path d="${spec.path}" fill="url(#${id}Fade)"/>
    </g>`).join('');

  host.innerHTML = `
    <svg viewBox="0 0 ${spec.w} ${spec.h}" preserveAspectRatio="none" overflow="visible" style="display:block;width:100%;height:100%">
      <defs>
        <filter id="${id}Blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="${GLOW_BLUR}"/>
        </filter>
        <linearGradient id="${id}Fade" x1="0" y1="${spec.fadeFrom}" x2="0" y2="${spec.fadeTo}" gradientUnits="userSpaceOnUse">
          <stop offset="0.197943" stop-color="#11344C"/>
          <stop offset="1" stop-color="#11344C" stop-opacity="0"/>
        </linearGradient>
      </defs>
      ${shapes}
    </svg>`;
}

function renderBalanceGlow() {
  const digits = document.getElementById('balanceInt').textContent
    .replace(/[^0-9]/g, '').split('').map(Number);
  for (const [id, spec] of Object.entries(GLOW_VARIANTS)) renderGlow(id, spec, digits);
}

renderBalanceGlow();

/* ---------- Account carousel (93:552 / 93:559) ----------
   Four accounts behind the balance; swipe the balance block or tap a dot.
   The balance and pill crossfade in place — the dots don't, so the active
   one stays visible while the number swaps behind it. */

const accounts = [
  { label: 'Current account *1234', int: 37025, dec: '.56' },
  { label: 'Savings account *5678', int: 82140, dec: '.20' },
  { label: 'Salary account *9012',  int: 14680, dec: '.75' },
  { label: 'Joint account *3456',   int: 58390, dec: '.08' },
];

const SWAP_MS = 180; // must match the .balance-amount-row opacity transition

const balanceIntEl = document.getElementById('balanceInt');
const balanceDecEl = document.getElementById('balanceDec');
const balanceIntCompactEl = document.getElementById('balanceIntCompact');
const balanceDecCompactEl = document.getElementById('balanceDecCompact');
const acctLabelEl = document.getElementById('acctLabel');
const acctLabelCompactEl = document.getElementById('acctLabelCompact');
const balanceDotsEl = document.getElementById('balanceDots');

let acctIndex = 0;
let swapping = false;

accounts.forEach((_, i) => {
  const dot = document.createElement('span');
  dot.className = 'acct-dot' + (i === 0 ? ' acct-dot--active' : '');
  dot.addEventListener('click', () => goToAccount(i));
  balanceDotsEl.appendChild(dot);
});

const acctDots = [...balanceDotsEl.children];

// writes the current account into both the tall and the compact header
function paintAccount() {
  const a = accounts[acctIndex];
  const formatted = a.int.toLocaleString('en-US');
  balanceIntEl.textContent = formatted;
  balanceIntCompactEl.textContent = formatted;
  balanceDecEl.textContent = a.dec;
  balanceDecCompactEl.textContent = a.dec;
  acctLabelEl.textContent = a.label;
  acctLabelCompactEl.textContent = a.label;
  renderBalanceGlow();          // digit colours follow the balance (v1)
  // looked up by id rather than closed over: the debug panel is built at the
  // bottom of this file, so its consts are still in the temporal dead zone here
  const slider = document.getElementById('dbgSlider');
  if (slider) {
    slider.value = a.int;
    document.getElementById('dbgOut').textContent = formatted;
  }
}

function goToAccount(i) {
  i = Math.max(0, Math.min(accounts.length - 1, i));
  if (i === acctIndex || swapping) return;
  acctIndex = i;
  acctDots.forEach((d, k) => d.classList.toggle('acct-dot--active', k === acctIndex));

  // fade out, swap the text at the bottom of the fade, fade back in
  swapping = true;
  phoneEl.classList.add('is-swapping');
  setTimeout(() => {
    paintAccount();
    phoneEl.classList.remove('is-swapping');
    swapping = false;
  }, SWAP_MS);
}

/* swipe across the balance block */
let acctStartX = null;

balanceMain.addEventListener('pointerdown', (e) => {
  acctStartX = e.clientX;
  // keep receiving events when a mouse drag strays outside the block —
  // otherwise the pointerup lands elsewhere and the swipe silently dies.
  // Not when the press starts on a dot: capture retargets the derived click
  // to balanceMain, which would swallow the dot's own click handler.
  if (!e.target.closest('.acct-dot')) balanceMain.setPointerCapture(e.pointerId);
});

balanceMain.addEventListener('pointerup', (e) => {
  if (acctStartX === null) return;
  const dx = (e.clientX - acctStartX) / phoneScale();
  acctStartX = null;
  if (Math.abs(dx) > 40) goToAccount(acctIndex + (dx < 0 ? 1 : -1));
});

balanceMain.addEventListener('pointercancel', () => { acctStartX = null; });

/* ---------- Promo ad carousel (auto, 4s per ad) ---------- */

const promoAds = [
  { title: 'Infinite', sub: 'Designed for exclusivity',    img: 'assets/promo-1-infinite.jpg' },
  { title: 'Grow',     sub: 'your savings smarter',        img: 'assets/promo-2-grow.jpg' },
  { title: 'Manage',   sub: 'banking services in the app', img: 'assets/promo-3-manage.jpg' },
  { title: 'Explore',  sub: 'investment opportunities',    img: 'assets/promo-4-explore.jpg' },
];

const AD_DURATION = 4000;

const promoSlidesEl = document.getElementById('promoSlides');
const promoDotsEl = document.getElementById('promoDots');

promoAds.forEach((ad, i) => {
  const slide = document.createElement('div');
  slide.className = 'promo-slide' + (i === 0 ? ' is-active' : '');
  slide.innerHTML = `
    <img class="promo-bg" src="${ad.img}" alt="">
    <div class="promo-copy">
      <p class="promo-title">${ad.title}</p>
      <p class="promo-sub">${ad.sub}</p>
    </div>`;
  promoSlidesEl.appendChild(slide);

  const dot = document.createElement('span');
  dot.className = 'promo-dot';
  dot.innerHTML = '<span class="promo-dot-fill"></span>';
  promoDotsEl.appendChild(dot);
});

const promoSlides = [...promoSlidesEl.children];
const promoDots = [...promoDotsEl.children];
let adIndex = 0;

function runAd(i) {
  promoSlides.forEach((s, k) => s.classList.toggle('is-active', k === i));
  promoDots.forEach((d, k) => {
    d.classList.toggle('is-active', k === i);
    const fill = d.firstElementChild;
    fill.style.transition = 'none';
    fill.style.width = '0%';
    if (k === i) {
      // force reflow so the width transition restarts from 0
      void fill.offsetWidth;
      fill.style.transition = `width ${AD_DURATION}ms linear`;
      fill.style.width = '100%';
    }
  });
}

runAd(0);
setInterval(() => {
  adIndex = (adIndex + 1) % promoAds.length;
  runAd(adIndex);
}, AD_DURATION);

/* ---------- Credit card carousel (swipe, animated limit bar) ---------- */

const creditCards = [
  {
    brandImgs: ['assets/chip-base.png', 'assets/chip-one.png'],
    name: 'One Credit Card',
    number: '•••• 5678',
    due: 'Due in<br>4 days',
    owe: '11,250', oweDec: '.00',
    available: 'Đ 33,750.00 available',
    usedPct: 24.6,
  },
  {
    brandImgs: ['assets/chip-base.png', 'assets/chip-one.png', 'assets/chip-super.png'],
    name: 'Super Saver Credit Card',
    number: '•••• 5678',
    due: 'Due in<br>15 days',
    owe: '32,250', oweDec: '.00',
    available: 'Đ 13,750.00 available',
    usedPct: 52.6,
  },
  {
    brandImgs: ['assets/chip-base.png', 'assets/chip-one.png', 'assets/chip-infinity.png'],
    name: 'Infinity Credit Card',
    number: '•••• 5678',
    due: 'Due in<br>3 days',
    owe: '42,340', oweDec: '.00',
    available: 'Đ 750.00 available',
    usedPct: 91.5,
  },
];

const ccTrack = document.getElementById('ccTrack');
const ccViewport = document.getElementById('ccViewport');
const ccIndicatorsEl = document.getElementById('ccIndicators');

creditCards.forEach((card, i) => {
  const el = document.createElement('div');
  el.className = 'credit-card-detail grad-stroke stroke-full';
  el.innerHTML = `
    <div class="card-top">
      <div class="card-brand">
        <span class="brand-chip">${card.brandImgs.map(src => `<img src="${src}" alt="">`).join('')}</span>
        <span class="card-titles">
          <span class="card-name">${card.name}</span>
          <span class="card-number">${card.number}</span>
        </span>
      </div>
      <span class="card-due">${card.due}</span>
    </div>
    <div class="card-mid">
      <div class="owe-row">
        <div class="amount-owe">
          <p class="owe-label">Amount you owe</p>
          <p class="owe-value"><span class="owe-cur">Đ</span><b>${card.owe}</b><span class="owe-dec">${card.oweDec}</span></p>
        </div>
        <p class="available">${card.available}</p>
      </div>
      <div class="progress-track"><div class="progress-fill" data-pct="${card.usedPct}"></div></div>
    </div>
    <div class="card-buttons">
      <button class="btn-pay grad-stroke stroke-lime">Pay Balance</button>
      <button class="btn-split">Split into<br>installments</button>
    </div>`;
  ccTrack.appendChild(el);

  const ind = document.createElement('span');
  ind.className = 'ind' + (i === 0 ? ' ind--active' : '');
  ccIndicatorsEl.appendChild(ind);
});

const ccCards = [...ccTrack.children];
const ccInds = [...ccIndicatorsEl.children];
let ccIndex = 0;

function animateBar(i) {
  const fill = ccCards[i].querySelector('.progress-fill');
  fill.style.transition = 'none';
  fill.style.width = '0%';
  void fill.offsetWidth;
  fill.style.transition = 'width 700ms cubic-bezier(0.22, 1, 0.36, 1)';
  fill.style.width = fill.dataset.pct + '%';
}

const CC_GAP = 32;

function ccOffset() {
  // measure the card's true position instead of multiplying widths, so
  // subpixel rounding can't leave a sliver of the previous card.
  // offsetLeft is unscaled layout px and ignores the track's own transform —
  // getBoundingClientRect would return *scaled* px and land the card short of
  // centre by a factor of --phone-scale on any screen that shrinks the phone.
  // .cc-track is positioned, so this is already relative to the track.
  return ccCards[ccIndex].offsetLeft;
}

function goToCard(i, animate = true) {
  ccIndex = Math.max(0, Math.min(creditCards.length - 1, i));
  ccTrack.style.transition = animate ? 'transform 400ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
  ccTrack.style.transform = `translateX(-${ccOffset()}px)`;
  ccInds.forEach((d, k) => d.classList.toggle('ind--active', k === ccIndex));
  animateBar(ccIndex);
}

goToCard(0, false);

/* swipe / drag */
let dragStartX = null;
let dragDelta = 0;

function dragStart(x) {
  dragStartX = x;
  dragDelta = 0;
  ccTrack.style.transition = 'none';
}

function dragMove(x) {
  if (dragStartX === null) return;
  // pointer coords are in screen px; the track moves in the phone's unscaled
  // layout px, so the drag has to be divided back out or the card lags the finger
  dragDelta = (x - dragStartX) / phoneScale();
  // resist at the edges
  if ((ccIndex === 0 && dragDelta > 0) || (ccIndex === creditCards.length - 1 && dragDelta < 0)) {
    dragDelta *= 0.35;
  }
  ccTrack.style.transform = `translateX(${dragDelta - ccOffset()}px)`;
}

function dragEnd() {
  if (dragStartX === null) return;
  const w = ccViewport.offsetWidth;
  if (Math.abs(dragDelta) > w * 0.2) {
    goToCard(ccIndex + (dragDelta < 0 ? 1 : -1));
  } else {
    goToCard(ccIndex);
  }
  dragStartX = null;
}

ccViewport.addEventListener('pointerdown', (e) => {
  dragStart(e.clientX);
  ccViewport.setPointerCapture(e.pointerId);
});
ccViewport.addEventListener('pointermove', (e) => dragMove(e.clientX));
ccViewport.addEventListener('pointerup', dragEnd);
ccViewport.addEventListener('pointercancel', dragEnd);

/* ---------- Debug slider: test the glow with any balance (v1 only) ---------- */

const debugPanel = document.createElement('div');
debugPanel.className = 'debug-panel';
debugPanel.innerHTML = `
  <label>Balance <output id="dbgOut">37,025</output></label>
  <input type="range" id="dbgSlider" min="10000" max="99999" step="1" value="37025">`;
document.body.appendChild(debugPanel);

const dbgSlider = document.getElementById('dbgSlider');
const dbgOut = document.getElementById('dbgOut');

dbgSlider.addEventListener('input', () => {
  const value = Number(dbgSlider.value);
  const formatted = value.toLocaleString('en-US');
  accounts[acctIndex].int = value; // sticks when you swipe away and back
  dbgOut.textContent = formatted;
  balanceIntEl.textContent = formatted;
  balanceIntCompactEl.textContent = formatted;
  renderBalanceGlow();
});

/* ---------- Boot ----------
   Runs last so the debug panel exists and fitPhone can measure it.
   Slot 1 is the gradient design after the swap, so this is not a no-op. */
setVersion('1');
