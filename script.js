/* StepElle — 6 halaman. Tidak ada data pribadi yang dikumpulkan.
   Penyimpanan lokal hanya untuk isi keranjang & favorit (id produk, ukuran, jumlah). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rupiah = v => 'Rp' + Math.round(v).toLocaleString('id-ID');

  /* ---------- Penyimpanan aman ---------- */
  const store = {
    get(k, fallback) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  let cart = store.get('stepelleCart', []).map(i => ({ ...i, size: String(i.size || 36), qty: Number(i.qty) || 1 }));
  const countEl = $('#cartCount');
  const bag = $('.bag');
  function updateBadge(bump) {
    if (!countEl) return;
    countEl.textContent = cart.reduce((s, i) => s + i.qty, 0);
    if (bump && bag) { bag.classList.remove('bump'); void bag.offsetWidth; bag.classList.add('bump'); }
  }
  function saveCart(bump) { store.set('stepelleCart', cart); updateBadge(bump); }
  updateBadge(false);

  /* ---------- Toast ---------- */
  const toast = $('#toast'); let toastTimer;
  function notify(msg) {
    if (!toast) return;
    toast.textContent = msg; toast.classList.add('visible');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300);
  }

  /* ---------- Transisi antarhalaman ---------- */
  const curtain = $('.page-curtain');
  function resetLeave() {
    document.body.classList.remove('is-leaving');
    if (curtain) { curtain.classList.remove('leaving'); curtain.style.animation = 'none'; curtain.style.transform = 'translateY(-101%)'; }
  }
  window.addEventListener('pageshow', e => { if (e.persisted) resetLeave(); });
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    if (a.target === '_blank' || a.hasAttribute('download')) return;
    if (a.protocol !== location.protocol || a.host !== location.host) return;
    if (a.getAttribute('aria-disabled') === 'true') return;
    const same = a.pathname === location.pathname;
    if (same && (a.hash || a.search === location.search)) return; // lompatan dalam halaman
    if (reduceMotion || !curtain) return;
    e.preventDefault();
    const url = a.href;
    document.body.classList.add('is-leaving');
    curtain.style.animation = ''; curtain.style.transform = '';
    curtain.classList.add('leaving');
    setTimeout(() => { location.href = url; }, 520);
  });

  /* ---------- Menu mobile ---------- */
  const toggle = $('.menu-toggle'), nav = $('.nav');
  if (toggle && nav) {
    toggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? '✕' : '☰';
    });
    document.addEventListener('click', e => {
      if (nav.classList.contains('open') && !e.target.closest('.nav') && !e.target.closest('.menu-toggle')) {
        nav.classList.remove('open'); toggle.setAttribute('aria-expanded', 'false'); toggle.textContent = '☰';
      }
    });
  }

  /* ---------- Efek tekan tombol ---------- */
  document.addEventListener('click', e => {
    const t = e.target.closest('button, .button, .nav a, .logo');
    if (!t || t.disabled) return;
    t.classList.remove('tap-animate'); void t.offsetWidth; t.classList.add('tap-animate');
    setTimeout(() => t.classList.remove('tap-animate'), 420);
  });

  /* ---------- Reveal saat scroll ---------- */
  const revealTargets = $$('.intro, .section-heading, .promise > div, .contact, .product-card, .reveal');
  revealTargets.forEach((el, i) => { el.classList.add('reveal'); });
  $$('.product-grid').forEach(g => { g.classList.add('stagger'); $$('.product-card', g).forEach((c, i) => c.style.setProperty('--n', i % 5)); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (en.isIntersecting) { en.target.classList.add('revealed'); io.unobserve(en.target); }
    }), { threshold: 0.12 });
    revealTargets.forEach(el => io.observe(el));
  } else revealTargets.forEach(el => el.classList.add('revealed'));

  /* ---------- Hitung naik (count-up) ---------- */
  const counters = $$('[data-count]');
  function runCount(el) {
    const target = Number(el.dataset.count); if (reduceMotion) { el.textContent = target; return; }
    const start = performance.now(), dur = 1400;
    const tick = now => {
      const p = Math.min((now - start) / dur, 1), eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  if ('IntersectionObserver' in window && counters.length) {
    const co = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { runCount(en.target); co.unobserve(en.target); } }), { threshold: 0.5 });
    counters.forEach(c => co.observe(c));
  } else counters.forEach(c => c.textContent = c.dataset.count);

  /* ---------- Progress scroll & tombol ke atas ---------- */
  const progress = $('#scrollProgress'), topBtn = $('#backToTop');
  function updateScrollUI() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    if (topBtn) topBtn.classList.toggle('show', window.scrollY > 450);
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true }); updateScrollUI();
  if (topBtn) topBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

  /* ---------- Efek miring 3D pada gambar produk (perangkat dengan mouse) ---------- */
  if (!reduceMotion && window.matchMedia('(hover:hover)').matches) {
    $$('.product-card').forEach(card => {
      const img = $('.product-image', card); if (!img) return;
      card.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        img.style.transform = `perspective(700px) rotateX(${(-y * 7).toFixed(2)}deg) rotateY(${(x * 9).toFixed(2)}deg)`;
      });
      card.addEventListener('pointerleave', () => { img.style.transform = ''; });
    });
  }

  /* ---------- Halaman Produk ---------- */
  const grid = $('#productGrid');
  if (grid) {
    const cards = $$('.product-card', grid);
    const search = $('#productSearch'), sort = $('#productSort'), favBtn = $('#wishlistFilter'), resultsCount = $('#resultsCount');
    const favorites = new Set(store.get('stepelleFavorites', []));
    let onlyFav = false;
    const idOf = c => c.dataset.id;
    const favCountEl = () => $('#wishlistCount');

    // Ukuran dari panduan ukuran (?size=38)
    const qs = new URLSearchParams(location.search).get('size');
    if (qs && /^(3[6-9]|4[0-2])$/.test(qs)) $$('.size-select').forEach(s => s.value = qs);

    function updateFavorites() {
      favCountEl().textContent = favorites.size;
      cards.forEach(c => {
        const b = $('.favorite-btn', c), on = favorites.has(idOf(c));
        b.classList.toggle('is-favorite', on); b.setAttribute('aria-pressed', String(on)); b.textContent = on ? '♥' : '♡';
      });
      store.set('stepelleFavorites', [...favorites]);
    }
    function applyProducts() {
      const term = (search.value || '').trim().toLocaleLowerCase('id');
      const visible = cards.filter(c => {
        const name = $('h3', c).textContent.toLocaleLowerCase('id'), d = $('.product-info p', c).textContent.toLocaleLowerCase('id');
        c.hidden = !((!term || name.includes(term) || d.includes(term)) && (!onlyFav || favorites.has(idOf(c))));
        return !c.hidden;
      });
      const mode = sort.value, price = c => Number($('.add-cart', c).dataset.price);
      visible.sort((a, b) => mode === 'low' ? price(a) - price(b) : mode === 'high' ? price(b) - price(a)
        : mode === 'az' ? $('h3', a).textContent.localeCompare($('h3', b).textContent, 'id') : cards.indexOf(a) - cards.indexOf(b));
      visible.forEach(c => grid.appendChild(c));
      resultsCount.textContent = visible.length ? `Menampilkan ${visible.length} dari ${cards.length} koleksi` : 'Produk tidak ditemukan. Coba kata kunci lain.';
    }
    search.addEventListener('input', applyProducts);
    sort.addEventListener('change', applyProducts);
    favBtn.addEventListener('click', () => {
      onlyFav = !onlyFav; favBtn.classList.toggle('active', onlyFav); favBtn.setAttribute('aria-pressed', String(onlyFav));
      favBtn.innerHTML = `${onlyFav ? '♥' : '♡'} Favorit <span id="wishlistCount">${favorites.size}</span>`; applyProducts();
    });

    function addToCart(id, name, price, size) {
      const ex = cart.find(i => i.id === id && String(i.size) === String(size));
      if (ex) ex.qty++; else cart.push({ id, name, price, size: String(size), qty: 1 });
      saveCart(true);
    }
    const modals = id => document.getElementById(id);
    const showModal = id => { modals(id).classList.add('show'); modals(id).setAttribute('aria-hidden', 'false'); };
    const hideModal = id => { modals(id).classList.remove('show'); modals(id).setAttribute('aria-hidden', 'true'); };
    $$('[data-close]').forEach(b => b.addEventListener('click', () => hideModal(b.dataset.close)));
    $$('.modal-backdrop').forEach(b => b.addEventListener('click', e => { if (e.target === b) hideModal(b.id); }));
    document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('.modal-backdrop.show').forEach(m => hideModal(m.id)); });

    grid.addEventListener('click', e => {
      const card = e.target.closest('.product-card'); if (!card) return;
      const id = idOf(card), add = $('.add-cart', card);
      if (e.target.closest('.add-cart')) {
        const size = $('.size-select', card).value;
        addToCart(id, add.dataset.name, Number(add.dataset.price), size);
        add.textContent = `✓ Ukuran ${size} ditambahkan`; add.classList.add('added');
        notify(`${add.dataset.name} ukuran ${size} masuk keranjang`);
        setTimeout(() => { add.textContent = '+ Tambah ke keranjang'; add.classList.remove('added'); }, 1300);
      }
      if (e.target.closest('.favorite-btn')) {
        favorites.has(id) ? favorites.delete(id) : favorites.add(id);
        updateFavorites(); notify(favorites.has(id) ? 'Ditambahkan ke favorit ♡' : 'Dihapus dari favorit');
        if (onlyFav) applyProducts();
      }
      if (e.target.closest('.quick-view')) {
        const img = $('.shoe', card), name = $('h3', card).textContent, desc = $('.product-info p', card).textContent, price = Number(add.dataset.price);
        const opts = [...$('.size-select', card).options].map(o => `<option value="${o.value}"${o.value === $('.size-select', card).value ? ' selected' : ''}>${o.value}</option>`).join('');
        $('#quickViewContent').innerHTML = `<div class="quick-view-layout"><div class="shoe ${[...img.classList].find(c => c.startsWith('shoe-'))} qv-img" role="img" aria-label="${img.getAttribute('aria-label')}"></div><div><p class="eyebrow">STEP-ELLE PICK</p><h2 id="quickViewTitle">${name}</h2><p>${desc}</p><strong class="quick-price">${rupiah(price)} <small>(contoh)</small></strong><p class="photo-caption">Foto (contoh)</p><label class="quick-size">Pilih ukuran <select id="quickSize">${opts}</select></label><button class="button" id="quickAdd" type="button">+ Tambah ke keranjang</button></div></div>`;
        showModal('quickViewModal');
        $('#quickAdd').addEventListener('click', () => {
          const size = $('#quickSize').value; addToCart(id, name, price, size); hideModal('quickViewModal'); notify(`${name} ukuran ${size} masuk keranjang`);
        });
      }
    });
    updateFavorites(); applyProducts();
  }

  /* ---------- Halaman Keranjang ---------- */
  const cartList = $('#cartItems');
  if (cartList) {
    const orderBtn = $('#orderBtn');
    const key = i => `data-id="${i.id}" data-size="${i.size}"`;
    function renderCart() {
      if (!cart.length) cartList.innerHTML = '<div class="empty-cart">Keranjangmu masih kosong. <a href="produk.html">Yuk, pilih sepatu favoritmu!</a></div>';
      else cartList.innerHTML = cart.map((i, n) => `<div class="cart-row" style="--n:${n}"><div><h3>${i.name}</h3><p>${rupiah(i.price)} <small>(contoh)</small> / pasang · Ukuran ${i.size}</p><div class="qty-control"><button type="button" data-action="minus" ${key(i)} aria-label="Kurangi">−</button><b>${i.qty}</b><button type="button" data-action="plus" ${key(i)} aria-label="Tambah">+</button><button class="remove-item" type="button" data-action="remove" ${key(i)}>Hapus</button></div></div><strong>${rupiah(i.price * i.qty)}</strong></div>`).join('');
      $('#cartTotal').textContent = rupiah(cart.reduce((s, i) => s + i.price * i.qty, 0));
      orderBtn.setAttribute('aria-disabled', String(!cart.length));
    }
    cartList.addEventListener('click', e => {
      const b = e.target.closest('button[data-action]'); if (!b) return;
      const item = cart.find(p => p.id === b.dataset.id && String(p.size) === b.dataset.size); if (!item) return;
      const act = b.dataset.action;
      const apply = () => {
        if (act === 'plus') item.qty++;
        if (act === 'minus') item.qty--;
        if (act === 'remove' || item.qty <= 0) cart = cart.filter(p => p !== item);
        saveCart(false); renderCart();
      };
      if ((act === 'remove' || (act === 'minus' && item.qty <= 1)) && !reduceMotion) {
        const row = b.closest('.cart-row'); row.classList.add('removing'); setTimeout(apply, 280);
      } else apply();
    });
    orderBtn.addEventListener('click', () => {
      if (!cart.length) return;
      const total = cart.reduce((s, i) => s + i.price * i.qty, 0);
      try { sessionStorage.setItem('stepelleOrder', JSON.stringify({ id: 'SE' + Date.now().toString().slice(-7), total, items: cart.map(i => ({ name: i.name, size: i.size, qty: i.qty, price: i.price })) })); } catch (e) {}
      cart = []; saveCart(false);
    });
    renderCart();
  }

  /* ---------- Halaman Terima kasih ---------- */
  const orderBox = $('#orderBox');
  if (orderBox) {
    let order = null; try { order = JSON.parse(sessionStorage.getItem('stepelleOrder') || 'null'); sessionStorage.removeItem('stepelleOrder'); } catch (e) {}
    if (order) {
      $('#thanksMsg').textContent = `Terima kasih sudah mencoba! Nomor pesanan simulasi: ${order.id}.`;
      orderBox.innerHTML = '<b>Ringkasan pesanan (simulasi)</b><br>' + order.items.map(i => `${i.name} (ukuran ${i.size}) × ${i.qty} — ${rupiah(i.price * i.qty)} (contoh)`).join('<br>') + `<br><b>Total: ${rupiah(order.total)} (contoh)</b>`;
      orderBox.hidden = false;
    }
    // Confetti
    const cv = $('#confetti');
    if (cv && !reduceMotion) {
      const ctx = cv.getContext('2d'); let W, H, parts = [], raf, t0;
      const size = () => { const r = cv.getBoundingClientRect(); W = cv.width = r.width; H = cv.height = r.height; };
      size(); window.addEventListener('resize', size);
      const colors = ['#79513a', '#c39a79', '#e8cdb7', '#a36e4d', '#526c46', '#f7e9dc'];
      for (let i = 0; i < 130; i++) parts.push({ x: Math.random() * W, y: -20 - Math.random() * H * .6, r: 4 + Math.random() * 6, vx: -1 + Math.random() * 2, vy: 2 + Math.random() * 3.5, a: Math.random() * 6, va: -.2 + Math.random() * .4, c: colors[i % colors.length] });
      const frame = now => {
        t0 = t0 || now; ctx.clearRect(0, 0, W, H);
        parts.forEach(p => { p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
        parts = parts.filter(p => p.y < H + 20);
        if (parts.length && now - t0 < 7000) raf = requestAnimationFrame(frame); else ctx.clearRect(0, 0, W, H);
      };
      setTimeout(() => { raf = requestAnimationFrame(frame); }, 900);
    }
  }

  /* ---------- Halaman Bantuan: FAQ & panduan ukuran ---------- */
  $$('.faq-q').forEach(q => q.addEventListener('click', () => {
    const open = q.getAttribute('aria-expanded') === 'true';
    $$('.faq-q').forEach(o => o.setAttribute('aria-expanded', 'false'));
    q.setAttribute('aria-expanded', String(!open));
  }));
  const range = $('#footRange');
  if (range) {
    const val = $('#footVal'), sizeEl = $('#sizeVal'), link = $('#sizeLink'), num = $('#sizeLinkNum'); let last = null;
    const calc = () => {
      const cm = parseFloat(range.value);
      const size = Math.min(42, Math.max(36, Math.round((cm + 1.5) * 1.5)));
      val.textContent = cm.toFixed(1).replace('.', ',');
      sizeEl.textContent = size; num.textContent = size; link.href = 'produk.html?size=' + size;
      if (size !== last) { sizeEl.classList.remove('pop'); void sizeEl.offsetWidth; sizeEl.classList.add('pop'); last = size; }
      const pct = (cm - range.min) / (range.max - range.min) * 100;
      range.style.background = `linear-gradient(90deg,var(--brown) ${pct}%,#e3d2c2 ${pct}%)`;
    };
    range.addEventListener('input', calc); calc();
  }
})();


/* ---------- GA4: klik link kuesioner ----------
   Mengirim event "klik_kuesioner" saat pengunjung mengklik link Google Forms
   (footer di semua halaman + kartu kuesioner di halaman Bantuan).
   Tidak mengirim data pribadi; hanya URL tujuan, letak link, dan judul halaman. */
(() => {
  const SELECTOR = 'a[href*="forms.gle"], a[href*="docs.google.com/forms"]';
  function sendSurveyClick(e) {
    const a = e.target.closest && e.target.closest(SELECTOR);
    if (!a) return;
    const location = a.classList.contains('survey-link') ? 'footer' : 'kartu_kuesioner';
    try {
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'klik_kuesioner', {
          link_url: a.href,
          click_location: location,
          page_title: document.title
        });
      }
    } catch (err) { /* abaikan: pelacakan tidak boleh mengganggu situs */ }
  }
  document.addEventListener('click', sendSurveyClick, true);
  // klik tengah (buka di tab baru lewat roda mouse)
  document.addEventListener('auxclick', e => { if (e.button === 1) sendSurveyClick(e); }, true);
})();
