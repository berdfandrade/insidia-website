(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  /* ---------- hero: isometric towers ---------- */
  const pal = { sky: ['#D9ECFF', '#AFD6FF', '#86BCF5'], coral: ['#FFDCD3', '#FFB5A5', '#F28E7A'], lime: ['#E8FBCF', '#C8F09E', '#9FD56C'], yellow: ['#FFF1B8', '#FFDD66', '#F2BE1F'] };
  const raw = [[90, 520, 38, 80, 'yellow'], [1385, 522, 40, 96, 'coral'], [180, 495, 58, 170, 'sky'], [1280, 497, 60, 190, 'lime'], [420, 486, 66, 232, 'lime'], [1020, 490, 64, 214, 'sky'], [300, 515, 46, 112, 'coral'], [1150, 512, 50, 140, 'yellow'], [545, 518, 40, 92, 'yellow'], [900, 518, 44, 104, 'coral']];
  const P = pts => pts.map(p => p.join(',')).join(' ');
  $('#towers').innerHTML = raw.slice().sort((a, b) => a[1] - b[1]).map(([cx, by, w, h, k]) => {
    const t = by - h, q = w / 2, c = pal[k];
    const wx1 = cx + w * .25, wx2 = cx + w * .75;
    // towers closer to the centre rise later, so the city "assembles" toward the crystal
    const delay = (0.15 + (1 - Math.abs(cx - 720) / 720) * 0.6).toFixed(2);
    return `<g class="tw" style="animation-delay:${delay}s" stroke="#141414" stroke-width="2" stroke-linejoin="round">
      <polygon points="${P([[cx - w, t], [cx, t + q], [cx, by + q], [cx - w, by]])}" fill="${c[1]}"/>
      <polygon points="${P([[cx, t + q], [cx + w, t], [cx + w, by], [cx, by + q]])}" fill="${c[2]}"/>
      <polygon points="${P([[cx, t - q], [cx + w, t], [cx, t + q], [cx - w, t]])}" fill="${c[0]}"/>
      <line x1="${wx1}" y1="${t + q * 1.1 + h * .25}" x2="${wx2}" y2="${t + q * .6 + h * .25}"/>
      <line x1="${wx1}" y1="${t + q * 1.1 + h * .5}" x2="${wx2}" y2="${t + q * .6 + h * .5}"/>
    </g>`;
  }).join('');

  /* ---------- hero: pointer parallax ---------- */
  const hero = $('[data-parallax]');
  if (!reduce && matchMedia('(pointer: fine)').matches) {
    const layers = $$('[data-depth]', hero);
    let raf = 0;
    hero.addEventListener('pointermove', e => {
      const r = hero.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => layers.forEach(l => {
        const d = +l.dataset.depth;
        l.style.transform = `translate(${(x * d).toFixed(1)}px, ${(y * d * .6).toFixed(1)}px)`;
      }));
    });
    hero.addEventListener('pointerleave', () => layers.forEach(l => (l.style.transform = '')));
  }

  /* ---------- active nav link ---------- */
  const navLinks = $$('.nav-links a');
  const navIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === '#' + en.target.id));
  }), { rootMargin: '-45% 0px -50% 0px' });
  navLinks.forEach(a => { const s = $(a.getAttribute('href')); if (s) navIO.observe(s); });

  /* ---------- scroll reveal ---------- */
  const revealIO = new IntersectionObserver(entries => entries.forEach(en => {
    if (!en.isIntersecting) return;
    const el = en.target;
    el.classList.add('in');
    revealIO.unobserve(el);
    // once revealed, drop the reveal transition so hover effects respond instantly
    el.addEventListener('transitionend', function done(ev) {
      if (ev.target !== el || ev.propertyName !== 'opacity') return;
      el.classList.remove('reveal');
      el.removeEventListener('transitionend', done);
    });
  }), { threshold: .12, rootMargin: '0px 0px -40px 0px' });
  $$('.reveal').forEach(el => revealIO.observe(el));

  /* ---------- cursor spotlight on cards ---------- */
  $$('.card').forEach(card => card.addEventListener('pointermove', e => {
    const r = card.getBoundingClientRect();
    card.style.setProperty('--mx', e.clientX - r.left + 'px');
    card.style.setProperty('--my', e.clientY - r.top + 'px');
  }));

  /* ---------- why carousel ---------- */
  const car = $('[data-carousel]');
  const why = [
    { bg: '#8EC5FF', them: 'Many suppliers, nobody owns it', us: 'One team, end to end' },
    { bg: '#B5F07D', them: 'A big reveal at the end', us: 'Progress you can click, weekly' },
    { bg: '#FF9B85', them: 'A chatbot on the homepage', us: 'Agents inside your workflow' }
  ];
  const slides = $$('[data-slide]', car), pills = $$('[data-go]', car), dots = $$('.dots span', car);
  const stage = $('[data-stage]', car), swaps = $$('.swap', stage);
  const DURATION = 6000;
  let cur = 0, timer = 0, hovering = false, visible = false;
  car.style.setProperty('--t', DURATION + 'ms');

  const show = i => {
    cur = (i + why.length) % why.length;
    slides.forEach((s, k) => (s.hidden = k !== cur));
    pills.forEach((p, k) => p.setAttribute('aria-pressed', k === cur));
    dots.forEach((d, k) => { d.classList.remove('on'); if (k === cur) { void d.offsetWidth; d.classList.add('on'); } });
    stage.style.setProperty('--bg', why[cur].bg);
    $('[data-them]', stage).textContent = why[cur].them;
    $('[data-us]', stage).textContent = why[cur].us;
    // restart the swap-in animation on the stage pieces
    swaps.forEach(el => { el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; });
    schedule();
  };
  const schedule = () => {
    clearTimeout(timer);
    const run = !reduce && visible && !hovering;
    car.classList.toggle('paused', !run);
    if (run) timer = setTimeout(() => show(cur + 1), DURATION);
  };
  pills.forEach(p => p.addEventListener('click', () => show(+p.dataset.go)));
  $('[data-prev]', car).addEventListener('click', () => show(cur - 1));
  $('[data-next]', car).addEventListener('click', () => show(cur + 1));
  car.addEventListener('pointerenter', () => { hovering = true; schedule(); });
  car.addEventListener('pointerleave', () => { hovering = false; show(cur); });
  car.addEventListener('focusin', () => { hovering = true; schedule(); });
  car.addEventListener('focusout', () => { hovering = false; schedule(); });
  new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) show(cur); else schedule(); }, { threshold: .4 }).observe(car);

  /* ---------- work filter ---------- */
  const filterBtns = $$('[data-filter]');
  const projects = $$('#projects .proj');
  filterBtns.forEach(btn => btn.addEventListener('click', () => {
    const f = btn.dataset.filter;
    filterBtns.forEach(b => b.setAttribute('aria-pressed', b === btn));
    let n = 0;
    projects.forEach(p => {
      const on = f === 'all' || p.dataset.kind === f;
      p.hidden = !on;
      p.classList.remove('pop');
      if (on) {
        p.classList.add('in');
        void p.offsetWidth;
        p.style.animationDelay = (n++ * 0.07) + 's';
        p.classList.add('pop');
      }
    });
  }));

  /* ---------- AI terminal: lines type themselves in, then loop ---------- */
  const term = $('[data-term]');
  const lines = $$('.tl', term);
  const status = $('[data-status]');
  if (reduce) {
    lines.forEach(l => l.classList.add('on'));
  } else {
    // keep each line's markup; we reveal its text node by node
    const sources = lines.map(l => l.innerHTML);
    const wait = ms => new Promise(r => setTimeout(r, ms));
    let running = false, inView = false;

    const typeLine = async (line, html) => {
      line.innerHTML = html;
      const texts = [];
      const walk = n => n.childNodes.forEach(c => (c.nodeType === 3 ? texts.push([c, c.textContent]) : walk(c)));
      walk(line);
      texts.forEach(([n]) => (n.textContent = ''));
      line.classList.add('on', 'typed');
      for (const [node, full] of texts) {
        for (let i = 1; i <= full.length; i++) { node.textContent = full.slice(0, i); await wait(18); }
      }
      line.classList.remove('typed');
    };

    const play = async () => {
      if (running) return;
      running = true;
      while (inView) {
        status.textContent = 'running';
        lines.forEach(l => { l.classList.remove('on'); l.innerHTML = ''; });
        await wait(400);
        for (let i = 0; i < lines.length && inView; i++) {
          await typeLine(lines[i], sources[i]);
          await wait(260);
        }
        if (!inView) break;
        status.textContent = 'done';
        await wait(4200);
      }
      // leave the full log visible when scrolled away
      lines.forEach((l, i) => { l.innerHTML = sources[i]; l.classList.add('on'); });
      running = false;
    };
    new IntersectionObserver(([en]) => { inView = en.isIntersecting; if (inView) play(); }, { threshold: .5 }).observe(term);
  }
})();
