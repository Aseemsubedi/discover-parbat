// Trek page interactions: itinerary accordion, FAQ, booking form
function toggleAcc(id) {
  const item = document.getElementById(id);
  const content = document.getElementById(id + '-content');
  if (!item || !content) return;
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.accordion-item').forEach((el) => el.classList.remove('open'));
  document.querySelectorAll('.accordion-content').forEach((el) => el.classList.remove('open'));
  if (!isOpen) {
    item.classList.add('open');
    content.classList.add('open');
  }
}

function toggleFaq(btn) {
  const item = btn.closest('.faq-item');
  if (!item) return;
  const isOpen = item.classList.contains('open');
  document.querySelectorAll('.faq-item').forEach((el) => el.classList.remove('open'));
  if (!isOpen) item.classList.add('open');
}

// Email + confirm email must match (typos lose real bookings)
function dpEmailsMatch(noFocus) {
  const a = document.getElementById('bk-email');
  const b = document.getElementById('bk-email-confirm');
  const err = document.getElementById('bk-email-error');
  if (!a || !b) return true;
  const ok = a.value.trim().toLowerCase() === b.value.trim().toLowerCase();
  b.classList.toggle('is-invalid', !ok);
  if (err) err.hidden = ok;
  if (!ok && !noFocus) b.focus();
  return ok;
}

async function handleBookingSubmit(event) {
  event.preventDefault();

  const form = document.getElementById('booking-form');
  const name = document.getElementById('bk-name').value.trim();
  const country = document.getElementById('bk-country').value;
  const email = document.getElementById('bk-email').value.trim();
  const whatsapp = document.getElementById('bk-whatsapp').value.trim();
  const trek = document.getElementById('bk-trek').value;
  const startDate = document.getElementById('bk-date').value;
  const pax = document.getElementById('bk-pax').value;
  const special = document.getElementById('bk-special').value.trim();

  if (!dpEmailsMatch()) return;

  const payload = new URLSearchParams({
    type: 'booking',
    name,
    country,
    email,
    whatsapp,
    trek,
    startDate,
    pax,
    special
  });

  const DP = window.DiscoverParbat || {};
  await DP.submitInquiry(payload, {
    whatsappMessage: DP.formatBookingMessage({
      name, country, email, whatsapp, trek, startDate, pax, special
    }),
    onSuccess: () => {
      form.reset();
      window.location.href = '/success';
    }
  });
}

// ─── BOOKING FORM TREK LIST ─────────────────────────────
// Edit this ONE list to change the "Trekking Name" dropdown on every trek page.
// Each name is exactly what arrives in the booking message.
const DP_TREKS = [
  'Kokhe Danda Trek',
  'Short Kokhe Danda Trek',
  'Multiple Viewpoints Trek',
  'Short Multiple Viewpoints Trek',
  'Mardi Himal Trek',
  'Mardi Himal and Poon Hill Trek',
  'Poon Hill Trek',
  'Khopra Ridge Trek',
  'Pikey Peak Trek',
  'Annapurna Base Camp Trek',
  'Annapurna Circuit Trek',
  'Lower Mustang Trek'
  // add new treks here, e.g. 'New Trek Name',
];

function buildTrekDropdown() {
  const sel = document.getElementById('bk-trek');
  if (!sel) return;

  // The trek this page marked "selected" in its HTML
  const current = sel.value;

  const make = (name, selected) => {
    const o = document.createElement('option');
    o.value = name;
    o.textContent = name;
    if (selected) o.selected = true;
    return o;
  };

  sel.innerHTML = '';

  // Page's own trek first (kept even if it is missing from DP_TREKS)
  if (current && current !== 'Not sure yet') {
    sel.appendChild(make(current, true));
  }
  sel.appendChild(make('Not sure yet', current === 'Not sure yet'));
  DP_TREKS
    .filter((t) => t !== current)
    .forEach((t) => sel.appendChild(make(t, false)));
}

document.addEventListener('DOMContentLoaded', () => {
  buildTrekDropdown();

  const emailConfirm = document.getElementById('bk-email-confirm');
  if (emailConfirm) {
    const recheck = () => {
      const err = document.getElementById('bk-email-error');
      if (err && !err.hidden) {
        const a = document.getElementById('bk-email').value.trim().toLowerCase();
        if (a === emailConfirm.value.trim().toLowerCase()) {
          err.hidden = true;
          emailConfirm.classList.remove('is-invalid');
        }
      }
    };
    emailConfirm.addEventListener('input', recheck);
    document.getElementById('bk-email').addEventListener('input', recheck);
    emailConfirm.addEventListener('blur', () => { if (emailConfirm.value.trim()) dpEmailsMatch(true); });
  }

  const dateInput = document.getElementById('bk-date');
  if (dateInput) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    dateInput.min = `${yyyy}-${mm}-${dd}`;
  }

  const carousel = document.getElementById('trek-gallery');
  if (carousel) {
    const slides = Array.from(carousel.querySelectorAll('.gallery-slide'));
    const dots = Array.from(carousel.querySelectorAll('.gallery-dot'));
    const counter = document.getElementById('gallery-counter');
    const total = slides.length;
    let current = 0;
    let timer = null;

    const goTo = (index) => {
      if (!total) return;
      current = (index + total) % total;
      slides.forEach((slide, i) => slide.classList.toggle('active', i === current));
      dots.forEach((dot, i) => dot.classList.toggle('active', i === current));
      if (counter) counter.textContent = `${current + 1} / ${total}`;
    };

    const next = () => goTo(current + 1);
    const prev = () => goTo(current - 1);

    const startAuto = () => {
      stopAuto();
      if (total > 1) timer = window.setInterval(next, 4000);
    };
    const stopAuto = () => {
      if (timer) {
        window.clearInterval(timer);
        timer = null;
      }
    };

    carousel.querySelector('.gallery-arrow-next')?.addEventListener('click', () => {
      next();
      startAuto();
    });
    carousel.querySelector('.gallery-arrow-prev')?.addEventListener('click', () => {
      prev();
      startAuto();
    });
    dots.forEach((dot) => {
      dot.addEventListener('click', () => {
        goTo(Number(dot.dataset.index || 0));
        startAuto();
      });
    });

    carousel.addEventListener('mouseenter', stopAuto);
    carousel.addEventListener('mouseleave', startAuto);

    startAuto();
  }
});

// Mobile/tablet: show cost + inclusions below the route map, above the FAQ.
// Desktop keeps them in the sidebar. Same markup, just moved.
(function () {
  const mq = window.matchMedia('(max-width: 1024px)');
  function placeCost() {
    const sidebar = document.querySelector('.sidebar');
    const faq = document.querySelector('.left-col .trek-faq');
    const pricing = document.querySelector('.pricing-card');
    const includes = document.querySelector('.includes-card');
    if (!sidebar || !faq || !pricing || !includes) return;
    let slot = document.getElementById('mobile-cost-slot');
    if (mq.matches) {
      if (!slot) {
        slot = document.createElement('div');
        slot.id = 'mobile-cost-slot';
        slot.style.cssText = 'display:flex;flex-direction:column;gap:20px;margin:0 0 40px;';
        faq.parentNode.insertBefore(slot, faq);
      }
      if (pricing.parentNode !== slot) {
        slot.appendChild(pricing);
        slot.appendChild(includes);
      }
    } else if (pricing.parentNode !== sidebar) {
      sidebar.insertBefore(includes, sidebar.firstChild);
      sidebar.insertBefore(pricing, includes);
      if (slot) slot.remove();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', placeCost);
  else placeCost();
  if (mq.addEventListener) mq.addEventListener('change', placeCost);
  else if (mq.addListener) mq.addListener(placeCost);
})();

// ─── Mobile section bar ─────────────────────────────────────────
// On phones and tablets (sidebar stacked under the content) a sticky row of
// pills under the header jumps to each part of the trek page. Built from the
// sections each page actually has, so it works on every trek page.
(function () {
  var mq = window.matchMedia('(max-width: 1024px)');
  var body = document.querySelector('.page-body');
  if (!body) return;
  var find = function (sel, text) {
    var els = Array.prototype.slice.call(document.querySelectorAll(sel));
    if (!text) return els[0] || null;
    return els.find(function (el) { var h = el.querySelector('h2,h3'); return h && text.test(h.textContent); }) || null;
  };
  var leftTitle = document.querySelector('.left-col .section-label');
  var items = [
    ['Overview', leftTitle],
    ['At a glance', find('.highlights-box', /glance/i)],
    ['Highlights', find('.highlights-box', /highlight/i)],
    ['Best time & cost', find('.plan-section')],
    ['Itinerary', find('.itinerary-section')],
    ['Map', document.getElementById('route-map')],
    ['FAQ', find('.trek-faq')],
    ['Reviews', document.getElementById('reviews')],
    ['Price', find('.pricing-card')],
    ['Includes', find('.includes-card')],
    ['Book', find('.booking-card')],
  ].filter(function (x) { return x[1]; });
  if (items.length < 3) return;

  // Order the pills the way the sections appear on screen. On phones the
  // price and inclusions cards sit above the FAQ, on desktop in the sidebar.
  var byPosition = function (a, b) {
    return a[1].compareDocumentPosition(b[1]) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
  };
  if (mq.matches) items.sort(byPosition);

  var nav = document.createElement('nav');
  nav.className = 'trek-secnav';
  nav.setAttribute('aria-label', 'On this page');
  var ul = document.createElement('ul');
  var links = items.map(function (x, i) {
    var el = x[1];
    if (!el.id) el.id = 'sec-' + x[0].toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '');
    el.classList.add('trek-sec-target');
    var li = document.createElement('li');
    var a = document.createElement('a');
    a.href = '#' + el.id;
    a.textContent = x[0];
    if (x[0] === 'Book') a.className = 'book';
    li.appendChild(a); ul.appendChild(li);
    return a;
  });
  nav.appendChild(ul);
  body.parentNode.insertBefore(nav, body);

  var setOn = function (id) {
    links.forEach(function (a) {
      var on = a.getAttribute('href') === '#' + id;
      a.classList.toggle('on', on);
      if (on && mq.matches) {
        var left = a.offsetLeft - 16;
        nav.scrollTo({ left: left, behavior: 'smooth' });
      }
    });
  };
  var reorder = function () {
    var lis = links.map(function (a) { return a.parentNode; });
    var order = items.slice();
    if (mq.matches) order.sort(byPosition);
    order.forEach(function (x) { ul.appendChild(lis[items.indexOf(x)]); });
  };
  if (mq.addEventListener) mq.addEventListener('change', reorder);
  else if (mq.addListener) mq.addListener(reorder);

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) setOn(e.target.id); });
    }, { rootMargin: '-140px 0px -65% 0px' });
    items.forEach(function (x) { io.observe(x[1]); });
  }
})();
