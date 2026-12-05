/* ==========================================================================
   1. PRELOADER & WELCOME ANIMATION (LOADER SCREEN)
   - Scramble-types the intro lines with a solid terminal block cursor while
     counting smoothly from 0% to 100%, then opens the portfolio with a
     smooth curtain-lift animation.
   - Handles tab visibility, backgrounding, and Chrome address-bar prerendering.
   ========================================================================== */

const loaderScreen = document.getElementById("loader-screen");

if (loaderScreen) {
  const loaderLines = Array.from(loaderScreen.querySelectorAll(".loader-line"));
  const loaderCounter = document.getElementById("loader-counter");
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const LOAD_DURATION = 1850;   // 0% -> 100% scramble-typing duration (ms)
  const HOLD_DONE_MS = 280;     // brief pause at 100% before opening (ms)
  const CURTAIN_DELAY_MS = 120; // inner fade lead before curtain lifts (ms)
  const CURTAIN_DURATION = 720; // matches CSS transition duration on .loader-screen
  const SCRAMBLE_CHARS = "abcdefghijklmnopqrstuvwxyz-_.";

  const lineTexts = loaderLines.map((el) => el.dataset.text || "");
  const totalChars = lineTexts.reduce((sum, txt) => sum + txt.length, 0);

  // Prevent scroll interactions while loader screen is active
  loaderScreen.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  loaderScreen.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

  let animationStarted = false;
  let sequenceFinished = false;
  let pageLoaded = false;
  let isDismissed = false;

  // Renders scramble-typed progress across lines and removes cursor when complete
  function renderLines(resolvedCount, done) {
    let remaining = resolvedCount;
    let activeAssigned = false;

    loaderLines.forEach((el, idx) => {
      const target = lineTexts[idx];

      if (done || remaining >= target.length) {
        el.textContent = target;
        remaining -= target.length;
        return;
      }

      if (!activeAssigned && remaining >= 0) {
        activeAssigned = true;
        const settled = target.slice(0, remaining);
        const tailLen = Math.min(7, target.length - remaining);
        let tail = "";
        for (let i = 0; i < tailLen; i++) {
          const ch = target[remaining + i];
          tail += ch === " " ? " " : SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
        }

        el.textContent = "";
        if (settled) el.appendChild(document.createTextNode(settled));
        if (tail) {
          const tailSpan = document.createElement("span");
          tailSpan.className = "loader-scramble-tail";
          tailSpan.textContent = tail;
          el.appendChild(tailSpan);
        }
        const cursorSpan = document.createElement("span");
        cursorSpan.className = "loader-block-cursor";
        el.appendChild(cursorSpan);
        remaining = -1;
        return;
      }

      el.textContent = "";
    });
  }

  function dismissLoader() {
    if (isDismissed) return;
    isDismissed = true;

    loaderScreen.classList.add("is-opening");
    document.body.classList.remove("loading");

    setTimeout(() => {
      loaderScreen.classList.add("hide");
    }, CURTAIN_DELAY_MS);

    setTimeout(() => {
      if (loaderScreen.parentNode) {
        loaderScreen.remove();
      }
    }, CURTAIN_DELAY_MS + CURTAIN_DURATION + 120);
  }

  function checkReady() {
    if (pageLoaded && sequenceFinished) {
      dismissLoader();
    }
  }

  function startAnimation() {
    if (animationStarted) return;
    animationStarted = true;

    if (prefersReduced) {
      renderLines(totalChars, true);
      if (loaderCounter) loaderCounter.textContent = "100%";
      setTimeout(() => {
        sequenceFinished = true;
        checkReady();
      }, 220);
      return;
    }

    const startTime = performance.now();
    let lastScrambleTick = 0;
    let lastResolved = -1;

    function tick(now) {
      if (isDismissed) return;
      const elapsed = now - startTime;
      const rawProgress = Math.min(1, elapsed / LOAD_DURATION);
      const easedProgress = 1 - Math.pow(1 - rawProgress, 1.35);

      const percent = Math.min(100, Math.floor(easedProgress * 100));
      if (loaderCounter) {
        loaderCounter.textContent = `${percent}%`;
      }

      const resolvedChars = Math.min(totalChars, Math.floor(easedProgress * totalChars));
      if (resolvedChars !== lastResolved || now - lastScrambleTick > 48) {
        lastResolved = resolvedChars;
        lastScrambleTick = now;
        renderLines(resolvedChars, rawProgress >= 1);
      }

      if (rawProgress < 1) {
        requestAnimationFrame(tick);
      } else {
        renderLines(totalChars, true);
        if (loaderCounter) loaderCounter.textContent = "100%";

        setTimeout(() => {
          sequenceFinished = true;
          checkReady();
        }, HOLD_DONE_MS);
      }
    }

    requestAnimationFrame(tick);
  }

  // Handle Tab Visibility & Prerendering:
  // Ensures the animation starts cleanly when opened in a new tab or prerendered.
  function initWhenVisible() {
    if (document.prerendering) {
      document.addEventListener("prerenderingchange", () => {
        initWhenVisible();
      }, { once: true });
      return;
    }

    if (document.visibilityState === "hidden") {
      const onVisible = () => {
        if (document.visibilityState === "visible") {
          document.removeEventListener("visibilitychange", onVisible);
          requestAnimationFrame(() => requestAnimationFrame(startAnimation));
        }
      };
      document.addEventListener("visibilitychange", onVisible);
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(startAnimation);
    });
  }

  // Page load status check
  if (document.readyState === "complete") {
    pageLoaded = true;
    checkReady();
  } else {
    window.addEventListener("load", () => {
      pageLoaded = true;
      checkReady();
    }, { once: true });
  }

  initWhenVisible();

  // Safety fallback: ensure screen opens even on slow connections
  setTimeout(dismissLoader, 5000);
}


/* ==========================================================================
   2. NAVIGATION BAR & MOBILE MENU
   - Mobile hamburger menu toggle with keyboard (Escape) and click-outside dismissal.
   - Dynamic active section link highlighting based on scroll position.
   ========================================================================== */

const links = document.querySelectorAll('.nav-elements a');
const sections = document.querySelectorAll('#home, #about, #skills, #projects, #contact');
const navBar = document.querySelector('.nav-bar');
const navToggle = document.getElementById('nav-toggle');
const compact = window.matchMedia('(max-width: 1100px)');

// Mobile menu toggle handling
if (navToggle && navBar) {
  function closeMenu() {
    navBar.classList.remove('menu-open');
    navToggle.classList.remove('is-active');
    navToggle.setAttribute('aria-expanded', 'false');
  }

  navToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const isOpen = navBar.classList.toggle('menu-open');
    navToggle.classList.toggle('is-active', isOpen);
    navToggle.setAttribute('aria-expanded', String(isOpen));
  });

  links.forEach((link) => {
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  document.addEventListener('click', (e) => {
    if (!navBar.contains(e.target)) {
      closeMenu();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navBar.classList.contains('menu-open')) {
      closeMenu();
    }
  });
}

// Active navigation link tracking on scroll
function updateActiveLink() {
  const line = compact.matches ? navBar.offsetHeight + 30 : window.innerHeight / 2;
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  let current = null;

  sections.forEach((section) => {
    const r = section.getBoundingClientRect();
    if (r.top <= line && r.bottom > line) current = section;
  });
  if (atBottom) current = sections[sections.length - 1];

  links.forEach((link) => {
    link.classList.toggle('active', !!current && link.getAttribute('href') === '#' + current.id);
  });
}

let ticking = false;
function onScroll() {
  if (ticking) return;
  ticking = true;
  requestAnimationFrame(() => {
    updateActiveLink();
    ticking = false;
  });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
updateActiveLink();


/* ==========================================================================
   3. SKILLS SECTION: 3D CUBE PERFORMANCE OBSERVER
   - Pauses the CSS 3D cube animation when scrolled offscreen to optimize GPU/CPU.
   ========================================================================== */

const boxes = document.querySelector('.boxes');
if (boxes && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    boxes.classList.toggle('is-offscreen', !entries[0].isIntersecting);
  }, { rootMargin: '100px' }).observe(boxes);
}


/* ==========================================================================
   4. PROJECTS SECTION
   - All project rows render natively as responsive CSS Editorial Scroll Rows.
   ========================================================================== */


/* ==========================================================================
   5. CONTACT SECTION: ROTATING TERMINAL QUOTES
   - Periodic fade cycle through retro computing and sci-fi quotes.
   - Respects user accessibility preferences (prefers-reduced-motion).
   ========================================================================== */

const contactQuoteText = document.getElementById('contact-quote-text');

if (contactQuoteText) {
  const contactQuotes = [
    '"shall we play a game?" - WarGames, 1983.',
    '"welcome to the real world." - The Matrix, 1999',
    '"may the force be with you." - Star Wars, 1977',
    '"sic parvis magna." - Uncharted, 2007',
    '"nothing is true, everything is permitted." - Assassin\'s Creed, 2007',
    '"praise the sun!" - Dark Souls, 2011',
    '"stay awhile and listen." - Diablo, 1996',
    '"hey, you. you\'re finally awake." - Skyrim, 2011'
  ];

  let currentQuoteIndex = 0;
  const FADE_OUT_MS = 450;
  const DISPLAY_MS = 3400;
  const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  function cycleQuote() {
    if (prefersReduced.matches) {
      currentQuoteIndex = (currentQuoteIndex + 1) % contactQuotes.length;
      contactQuoteText.textContent = contactQuotes[currentQuoteIndex];
      return;
    }

    contactQuoteText.classList.add('is-fading');
    setTimeout(() => {
      currentQuoteIndex = (currentQuoteIndex + 1) % contactQuotes.length;
      contactQuoteText.textContent = contactQuotes[currentQuoteIndex];
      contactQuoteText.classList.remove('is-fading');
    }, FADE_OUT_MS);
  }

  setInterval(cycleQuote, DISPLAY_MS + FADE_OUT_MS);
}


/* ==========================================================================
   6. FOOTER SECTION & GLOBAL PAGE UTILITIES
   - Preserves natural scroll position across page reloads (scrollRestoration = 'auto').
   - Smooth animated scrolling to top for the footer 'back to top ↑' button.
   ========================================================================== */

// Restore natural browser scroll position on page refresh
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'auto';
}

// Smooth scroll to top when clicking the footer back-to-top button
const backToTop = document.querySelector('.back-to-top');

if (backToTop) {
  backToTop.addEventListener('click', (e) => {
    e.preventDefault();
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
    if (history.pushState) {
      history.pushState(null, '', '#home');
    }
  });
}
