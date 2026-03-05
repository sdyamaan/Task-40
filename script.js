/* ════════════════════════════════════════════════════════
   AXIOM DOCS — Isometric 3D Grid  |  script.js

   Modules:
   1. AnimatedGrid   — Canvas background isometric dot grid
   2. FilterSystem   — Category filter with animated transitions
   3. SearchSystem   — Live search across card content
   4. CardHover3D    — Gyroscope-style 3D tilt on cards
   5. ThemeToggle    — Dark/light toggle with CSS var swap
   6. ScrollReveal   — Intersection observer entrance animation
   7. KeyboardNav    — Full keyboard navigation support
   8. TypedBadge     — Typewriter on hero badge
════════════════════════════════════════════════════════ */

'use strict';

/* ════════════════════════════════════════════════════════
   1. ANIMATED ISOMETRIC CANVAS BACKGROUND
════════════════════════════════════════════════════════ */
class AnimatedGrid {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx    = canvas.getContext('2d');
    this.cols   = [];
    this.raf    = null;
    this.t      = 0;

    this.resize();
    window.addEventListener('resize', () => this.resize());
    this.loop();
  }

  resize() {
    this.canvas.width  = window.innerWidth;
    this.canvas.height = window.innerHeight;
    this.buildGrid();
  }

  buildGrid() {
    this.cols = [];
    const spacing = 54;
    const isoAngle = Math.PI / 6; // 30°

    // Isometric grid points
    const cols = Math.ceil(this.canvas.width  / spacing) + 4;
    const rows = Math.ceil(this.canvas.height / spacing) + 4;

    for (let col = -2; col < cols; col++) {
      for (let row = -2; row < rows; row++) {
        // Convert grid to isometric screen coordinates
        const x = (col - row) * spacing * Math.cos(isoAngle) + this.canvas.width / 2;
        const y = (col + row) * spacing * Math.sin(isoAngle) * 0.6;

        this.cols.push({
          x, y,
          phase:    Math.random() * Math.PI * 2,
          speed:    0.004 + Math.random() * 0.004,
          baseAlpha: 0.03 + Math.random() * 0.04,
          size:     1 + Math.random(),
          color:    Math.random() > 0.85
            ? (Math.random() > 0.5 ? '#00ffc8' : '#00a3ff')
            : '#ffffff',
        });
      }
    }
  }

  loop() {
    this.t += 0.012;
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // Draw faint isometric grid lines first
    this.drawGridLines();

    // Draw animated dots
    for (const p of this.cols) {
      const alpha = p.baseAlpha + Math.sin(this.t * p.speed * 100 + p.phase) * 0.025;
      ctx.save();
      ctx.globalAlpha = Math.max(0, alpha);
      ctx.fillStyle   = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    this.raf = requestAnimationFrame(() => this.loop());
  }

  drawGridLines() {
    const ctx     = this.ctx;
    const spacing = 54;
    const isoAngle = Math.PI / 6;
    const w = this.canvas.width, h = this.canvas.height;
    const cols = Math.ceil(w / spacing) + 8;
    const rows = Math.ceil(h / spacing) + 8;
    const cx = w / 2;

    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.025)';
    ctx.lineWidth = 0.5;

    // Lines in one iso direction
    for (let col = -4; col < cols; col++) {
      ctx.beginPath();
      ctx.moveTo((col - (-4)) * spacing * Math.cos(isoAngle) + cx - 4 * spacing * Math.cos(isoAngle),
                 (col + (-4)) * spacing * Math.sin(isoAngle) * 0.6);
      ctx.lineTo((col - rows) * spacing * Math.cos(isoAngle) + cx - 4 * spacing * Math.cos(isoAngle) + rows * spacing * Math.cos(isoAngle),
                 (col + rows) * spacing * Math.sin(isoAngle) * 0.6);
      ctx.stroke();
    }

    // Lines in other iso direction
    for (let row = -4; row < rows; row++) {
      ctx.beginPath();
      ctx.moveTo((-4 - row) * spacing * Math.cos(isoAngle) + cx,
                 (-4 + row) * spacing * Math.sin(isoAngle) * 0.6);
      ctx.lineTo((cols - row) * spacing * Math.cos(isoAngle) + cx,
                 (cols + row) * spacing * Math.sin(isoAngle) * 0.6);
      ctx.stroke();
    }

    ctx.restore();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener('resize', this.resize);
  }
}

/* ════════════════════════════════════════════════════════
   2. FILTER SYSTEM
════════════════════════════════════════════════════════ */
class FilterSystem {
  constructor() {
    this.buttons = document.querySelectorAll('.filter-btn');
    this.cards   = document.querySelectorAll('.iso-card');
    this.current = 'all';
    this.bind();
  }

  bind() {
    this.buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        this.setFilter(btn.dataset.filter);
      });
    });
  }

  setFilter(filter) {
    if (filter === this.current) return;
    this.current = filter;

    // Update button states
    this.buttons.forEach(btn => {
      btn.classList.toggle('filter-btn--active', btn.dataset.filter === filter);
    });

    // Animate cards
    this.cards.forEach((card, i) => {
      const cat   = card.dataset.category;
      const show  = filter === 'all' || cat === filter;

      if (show) {
        card.classList.remove('is-hidden');
        card.style.animationDelay = `${i * 0.04}s`;
        card.classList.add('is-visible');
      } else {
        card.classList.remove('is-visible');
        card.classList.add('is-hidden');
      }
    });

    // Announce to screen readers
    const count = filter === 'all'
      ? this.cards.length
      : [...this.cards].filter(c => c.dataset.category === filter).length;
    this.announce(`Showing ${count} ${filter === 'all' ? 'all' : filter} items`);
  }

  announce(msg) {
    let live = document.getElementById('srLive');
    if (!live) {
      live = document.createElement('div');
      live.id = 'srLive';
      live.setAttribute('aria-live', 'polite');
      live.setAttribute('aria-atomic', 'true');
      live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);';
      document.body.appendChild(live);
    }
    live.textContent = msg;
  }
}

/* ════════════════════════════════════════════════════════
   3. SEARCH SYSTEM
════════════════════════════════════════════════════════ */
class SearchSystem {
  constructor() {
    this.input = document.querySelector('.search-bar__input');
    this.cards = document.querySelectorAll('.iso-card');
    this.debounceTimer = null;

    if (this.input) {
      this.input.addEventListener('input', () => {
        clearTimeout(this.debounceTimer);
        this.debounceTimer = setTimeout(() => this.search(this.input.value), 250);
      });

      // CMD+K focus
      document.addEventListener('keydown', e => {
        if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
          e.preventDefault();
          this.input.focus();
          this.input.select();
        }
        if (e.key === 'Escape' && document.activeElement === this.input) {
          this.input.value = '';
          this.search('');
          this.input.blur();
        }
      });
    }
  }

  search(query) {
    const q = query.toLowerCase().trim();

    this.cards.forEach(card => {
      if (!q) {
        card.classList.remove('is-hidden');
        card.classList.add('is-visible');
        return;
      }

      const text = card.textContent.toLowerCase();
      const match = text.includes(q);

      if (match) {
        card.classList.remove('is-hidden');
        card.classList.add('is-visible');
      } else {
        card.classList.remove('is-visible');
        card.classList.add('is-hidden');
      }
    });
  }
}

/* ════════════════════════════════════════════════════════
   4. 3D CARD TILT (Gyroscope-style perspective)
════════════════════════════════════════════════════════ */
class CardTilt3D {
  constructor() {
    this.cards = document.querySelectorAll('.iso-card');
    this.bind();
  }

  bind() {
    this.cards.forEach(card => {
      let raf;

      card.addEventListener('mousemove', e => {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => this.tilt(card, e));
      });

      card.addEventListener('mouseleave', () => {
        cancelAnimationFrame(raf);
        card.style.transform = '';
        card.style.transition = `transform 0.5s cubic-bezier(0.34,1.3,0.64,1)`;
        // Restore hover transform via CSS
        setTimeout(() => { card.style.transition = ''; card.style.transform = ''; }, 500);
      });
    });
  }

  tilt(card, e) {
    const rect = card.getBoundingClientRect();
    const cx   = rect.left + rect.width  / 2;
    const cy   = rect.top  + rect.height / 2;
    const dx   = (e.clientX - cx) / (rect.width  / 2);
    const dy   = (e.clientY - cy) / (rect.height / 2);

    const rotX = -dy * 6;
    const rotY =  dx * 6;

    card.style.transform = `translateY(-6px) scale(1.01) perspective(800px) rotateX(${rotX}deg) rotateY(${rotY}deg)`;
    card.style.transition = 'transform 0.08s linear';

    // Move the iso cube within for parallax
    const cube = card.querySelector('.iso-card__cube');
    if (cube) {
      cube.style.transform = `rotateX(${54.7 + rotX * 0.4}deg) rotateZ(${45 + rotY * 0.4}deg) scale(1.1)`;
    }
  }
}

/* ════════════════════════════════════════════════════════
   5. THEME TOGGLE
════════════════════════════════════════════════════════ */
class ThemeToggle {
  constructor() {
    this.btn     = document.getElementById('themeToggle');
    this.isDark  = true;
    this.lightVars = {
      '--bg-1': '#f4f5f7',
      '--bg-2': '#ecedf0',
      '--bg-3': '#e4e5ea',
      '--surface-1': '#ffffff',
      '--surface-2': '#f8f9fb',
      '--surface-3': '#eef0f4',
      '--border-1': 'rgba(0,0,0,0.06)',
      '--border-2': 'rgba(0,0,0,0.1)',
      '--border-3': 'rgba(0,0,0,0.15)',
      '--text-1': '#0f111a',
      '--text-2': '#4a4e63',
      '--text-3': '#8b90a8',
    };

    if (this.btn) {
      this.btn.addEventListener('click', () => this.toggle());
      this.btn.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.toggle(); }
      });
    }
  }

  toggle() {
    this.isDark = !this.isDark;
    const root  = document.documentElement;

    if (!this.isDark) {
      Object.entries(this.lightVars).forEach(([k, v]) => root.style.setProperty(k, v));
      this.btn.innerHTML = '<i class="bi bi-sun-fill"></i>';
      this.btn.setAttribute('aria-checked', 'false');
    } else {
      Object.keys(this.lightVars).forEach(k => root.style.removeProperty(k));
      this.btn.innerHTML = '<i class="bi bi-moon-stars-fill"></i>';
      this.btn.setAttribute('aria-checked', 'true');
    }

    // Animate the canvas accordingly
    const canvas = document.getElementById('bgCanvas');
    if (canvas) {
      canvas.style.opacity = this.isDark ? '0.7' : '0.25';
    }
  }
}

/* ════════════════════════════════════════════════════════
   6. SCROLL REVEAL
════════════════════════════════════════════════════════ */
class ScrollReveal {
  constructor() {
    const targets = document.querySelectorAll('.iso-card, .hero__content, .filter-bar');

    if (!('IntersectionObserver' in window)) return;

    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.style.animationPlayState = 'running';
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });

    targets.forEach(el => {
      el.style.animationPlayState = 'paused';
      io.observe(el);
    });
  }
}

/* ════════════════════════════════════════════════════════
   7. KEYBOARD NAVIGATION
════════════════════════════════════════════════════════ */
class KeyboardNav {
  constructor() {
    const cards = [...document.querySelectorAll('.iso-card')];

    document.addEventListener('keydown', e => {
      const focused = document.activeElement;
      const idx     = cards.indexOf(focused);
      if (idx === -1) return;

      const cols = this.getColCount();

      if (e.key === 'ArrowRight') { e.preventDefault(); this.focus(cards, idx + 1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); this.focus(cards, idx - 1); }
      if (e.key === 'ArrowDown')  { e.preventDefault(); this.focus(cards, idx + cols); }
      if (e.key === 'ArrowUp')    { e.preventDefault(); this.focus(cards, idx - cols); }
      if (e.key === 'Enter')      { focused.querySelector('.iso-card__link')?.click(); }
    });
  }

  focus(cards, i) {
    const target = cards[Math.max(0, Math.min(i, cards.length - 1))];
    if (target && !target.classList.contains('is-hidden')) target.focus();
  }

  getColCount() {
    const w = window.innerWidth;
    if (w >= 1200) return 3;
    if (w >= 768)  return 2;
    return 1;
  }
}

/* ════════════════════════════════════════════════════════
   8. TYPEWRITER BADGE EFFECT
════════════════════════════════════════════════════════ */
class TypewriterBadge {
  constructor() {
    const badge = document.querySelector('.hero__badge');
    if (!badge) return;

    const texts = [
      'New in v4.2 — Streaming API & Edge Runtime',
      '40k+ developers trust Axiom',
      'SOC 2 Type II certified platform',
      'Built for the modern data stack',
    ];

    let textIdx = 0;
    let charIdx = 0;
    let deleting = false;
    let delay    = 80;

    // Preserve the pulse dot
    const dot = badge.querySelector('.pulse-dot');
    const textNode = document.createTextNode('');
    badge.innerHTML = '';
    if (dot) badge.appendChild(dot);
    badge.appendChild(textNode);

    const tick = () => {
      const current = texts[textIdx];

      if (!deleting) {
        textNode.textContent = current.slice(0, charIdx + 1);
        charIdx++;
        if (charIdx === current.length) {
          deleting = true;
          delay = 3000; // Pause at full text
        } else {
          delay = 40 + Math.random() * 40;
        }
      } else {
        textNode.textContent = current.slice(0, charIdx - 1);
        charIdx--;
        if (charIdx === 0) {
          deleting = false;
          textIdx  = (textIdx + 1) % texts.length;
          delay    = 400;
        } else {
          delay = 22;
        }
      }

      setTimeout(tick, delay);
    };

    setTimeout(tick, 1200);
  }
}

/* ════════════════════════════════════════════════════════
   9. CODE PREVIEW HOVER — syntax highlight pulse
════════════════════════════════════════════════════════ */
class CodePreviewEffect {
  constructor() {
    document.querySelectorAll('.iso-card__code-preview').forEach(block => {
      block.addEventListener('mouseenter', () => {
        const lines = block.querySelectorAll('.code-line');
        lines.forEach((line, i) => {
          setTimeout(() => {
            line.style.transition = 'opacity 0.15s';
            line.style.opacity = '1';
            line.style.transform = 'translateX(3px)';
            setTimeout(() => { line.style.transform = ''; }, 200);
          }, i * 60);
        });
      });
    });
  }
}

/* ════════════════════════════════════════════════════════
   10. ENDPOINT HOVER HIGHLIGHT
════════════════════════════════════════════════════════ */
class EndpointHighlight {
  constructor() {
    document.querySelectorAll('.endpoint').forEach(ep => {
      ep.addEventListener('mouseenter', () => {
        ep.style.background = 'rgba(0,255,200,0.04)';
        ep.style.paddingLeft = '0.5rem';
        ep.style.marginLeft = '-0.5rem';
        ep.style.transition = 'all 0.15s ease';
      });
      ep.addEventListener('mouseleave', () => {
        ep.style.background = '';
        ep.style.paddingLeft = '';
        ep.style.marginLeft = '';
      });
    });
  }
}

/* ════════════════════════════════════════════════════════
   11. HERO ISO BLOCKS — mouse parallax
════════════════════════════════════════════════════════ */
class HeroParallax {
  constructor() {
    const scene  = document.querySelector('.hero__iso-scene');
    const blocks = document.querySelectorAll('.iso-block');
    if (!scene || !blocks.length) return;

    document.addEventListener('mousemove', e => {
      const cx = window.innerWidth  / 2;
      const cy = window.innerHeight / 2;
      const dx = (e.clientX - cx) / cx;
      const dy = (e.clientY - cy) / cy;

      blocks.forEach((block, i) => {
        const depth = 1 + (i % 3) * 0.5;
        const ox = dx * 12 * depth;
        const oy = dy * 8  * depth;
        block.style.transform = `
          rotateX(var(--iso-rotate-x))
          rotateZ(var(--iso-rotate-z))
          translate3d(
            calc(var(--ix,0)*80px + ${ox}px),
            calc(var(--iy,0)*80px + ${oy}px),
            calc(var(--iz,0)*20px)
          )
        `;
      });
    });
  }
}

/* ════════════════════════════════════════════════════════
   12. STAT COUNTER ANIMATION
════════════════════════════════════════════════════════ */
class StatCounter {
  constructor() {
    const stats = document.querySelectorAll('.stat span');
    if (!stats.length) return;

    const targets = [40000, 200, 99.9];
    const formats = [
      v => v >= 1000 ? Math.round(v/1000) + 'k+' : v + '',
      v => Math.round(v) + '+',
      v => v.toFixed(1) + '%',
    ];

    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        io.disconnect();

        stats.forEach((el, i) => {
          const target = targets[i];
          const fmt    = formats[i];
          const dur    = 1600;
          const start  = performance.now();

          const step = now => {
            const p   = Math.min((now - start) / dur, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = fmt(eased * target);
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
        });
      });
    }, { threshold: 0.5 });

    const statsSection = document.querySelector('.hero__stats');
    if (statsSection) io.observe(statsSection);
  }
}

/* ════════════════════════════════════════════════════════
   INIT — Boot all systems
════════════════════════════════════════════════════════ */
document.addEventListener('DOMContentLoaded', () => {
  // Animated background
  const canvas = document.getElementById('bgCanvas');
  if (canvas) new AnimatedGrid(canvas);

  // Core systems
  new FilterSystem();
  new SearchSystem();
  new CardTilt3D();
  new ThemeToggle();
  new ScrollReveal();
  new KeyboardNav();
  new TypewriterBadge();
  new CodePreviewEffect();
  new EndpointHighlight();
  new HeroParallax();
  new StatCounter();

  // Mark all cards visible initially
  document.querySelectorAll('.iso-card').forEach(card => card.classList.add('is-visible'));

  // Log system boot (fun easter egg)
  console.log('%c⬡ Axiom Docs', 'color:#00ffc8;font-family:monospace;font-size:1.4rem;font-weight:bold;');
  console.log('%cAll systems operational. Happy building.', 'color:#8b90a8;font-family:monospace;');
});