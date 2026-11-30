/* ==========================================================================
   1. PRELOADER & WELCOME ANIMATION (LOADER SCREEN)
   - Manages CSS letter-rise animation sequence and word hold.
   - Handles tab visibility, backgrounding, and Chrome address-bar prerendering.
   - Dismisses cleanly with smooth fade-out once the page has fully loaded.
   ========================================================================== */

const loaderScreen = document.getElementById("loader-screen");

if (loaderScreen) {
  const loader = loaderScreen.querySelector(".loader");
  const ANIMATION_DURATION = 1070; // 420ms delay on 7th letter + 650ms animation
  const HOLD_DURATION = 500;       // hold completed word
  const FADE_DURATION = 450;       // fade away to reveal home

  // Prevent scroll interactions while welcome screen is displayed
  loaderScreen.addEventListener("wheel", (e) => e.preventDefault(), { passive: false });
  loaderScreen.addEventListener("touchmove", (e) => e.preventDefault(), { passive: false });

  let animationStarted = false;
  let animationFinished = false;
  let pageLoaded = false;
  let isDismissed = false;

  function dismissLoader() {
    if (isDismissed) return;
    isDismissed = true;

    if (loader) {
      loader.style.transition = "opacity 300ms ease, transform 300ms ease";
      loader.style.opacity = "0";
      loader.style.transform = "translateY(-8px)";
    }

    loaderScreen.style.transition = `opacity ${FADE_DURATION}ms ease, visibility ${FADE_DURATION}ms ease`;
    loaderScreen.classList.add("hide");
    document.body.classList.remove("loading");

    setTimeout(() => {
      if (loaderScreen.parentNode) {
        loaderScreen.remove();
      }
    }, FADE_DURATION + 100);
  }

  function checkReady() {
    if (pageLoaded && animationFinished) {
      dismissLoader();
    }
  }

  function startAnimation() {
    if (animationStarted) return;
    animationStarted = true;

    // Trigger the CSS letter rise animation
    if (loader) {
      loader.classList.add("animate");
    }

    // Wait for the full animation to finish + hold period
    setTimeout(() => {
      animationFinished = true;
      checkReady();
    }, ANIMATION_DURATION + HOLD_DURATION);
  }

  // Handle Tab Visibility & Prerendering:
  // When opening in a new tab or when Chrome prerenders from the address bar,
  // ensure the animation only plays when the tab is actually active and visible.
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

    // Active tab: start animation smoothly on next animation frame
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

  // Start animation as soon as the tab is active and visible
  initWhenVisible();

  // Safety fallback: ensure screen is dismissed even if network is very slow
  setTimeout(dismissLoader, 4000);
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
   4. PROJECTS SECTION: INTERACTIVE GIT-BRANCH TREE
   - Alternating git-branch tree navigator with live preview display.
   - 90ms hover delay to prevent rapid flicking on cursor movement.
   - Instant click activation and keyboard arrow (Up/Down/Left/Right) navigation.
   - Synchronizes desktop display and mobile expandable drawer states.
   - Interactive upcoming project slot tooltip.
   ========================================================================== */

const treeNodes = document.querySelectorAll('.tree-node');
const projectDisplay = document.getElementById('p-panel');
const projCounter = document.getElementById('proj-counter');
const projTitle = document.getElementById('proj-title');
const projTagline = document.getElementById('proj-tagline');
const projDesc = document.getElementById('proj-desc');
const projTech = document.getElementById('proj-tech');
const projLink = document.getElementById('proj-link');
const projWindowTitle = document.getElementById('proj-window-title');
const previewPics = document.querySelectorAll('.preview-pic');
const upcomingSlot = document.querySelector('.tree-upcoming');

if (treeNodes.length && projectDisplay) {
  const projectsData = [
    {
      num: '01 / 04 · pomodoro/',
      title: 'Pomodoro Timer',
      tagline: 'a focus timer that lives on your desktop.',
      desc: 'A simple desktop Pomodoro timer built with C++ and Qt6 Widgets to boost focus and track productivity intervals.',
      tech: ['C++17', 'Qt6 (Widgets)', 'CMake'],
      link: 'https://github.com/amrit978/pomodoro-timer',
      windowTitle: 'pomodoro-timer.app'
    },
    {
      num: '02 / 04 · tipcalculator/',
      title: 'Tip Calculator',
      tagline: 'real-time bill splitting with dark mode.',
      desc: 'A sleek single-page tip calculator featuring instant real-time bill calculations, custom tipping percentages, and responsive dark mode.',
      tech: ['HTML5', 'CSS3', 'JavaScript'],
      link: 'https://github.com/amrit978/Tip-Calculator',
      windowTitle: 'tip-calculator.web'
    },
    {
      num: '03 / 04 · expensetracker/',
      title: 'Expense Tracker',
      tagline: 'know where your money goes.',
      desc: 'A personal finance web app to record, categorize, and review expenses with date filters and visual budget breakdowns.',
      tech: ['Python', 'Flask', 'SQLite', 'Jinja2'],
      link: 'https://github.com/amrit978/Expense-Tracker',
      windowTitle: 'expense-tracker.py'
    },
    {
      num: '04 / 04 · wishfor/',
      title: 'Wishfor',
      tagline: 'a quiet room where everyone wears a mask.',
      desc: 'An anonymous peer sanctuary where anyone can share whatever weighs on them without judgment, tracking, or identity exposure.',
      tech: ['Next.js 14', 'TypeScript 5', 'Tailwind CSS', 'Web Audio API'],
      link: 'https://github.com/amrit978/Wishfor',
      windowTitle: 'wishfor.sanctuary'
    }
  ];

  let activeIndex = -1;
  let hoverTimeout = null;

  // Switches the active project across both desktop and mobile viewports
  function setProject(index) {
    if (index === activeIndex) return;
    const data = projectsData[index];
    if (!data) return;

    activeIndex = index;

    // 1. Synchronize active state on tree nodes (desktop + mobile drawers)
    treeNodes.forEach((node, i) => {
      const isActive = i === index;
      node.classList.toggle('is-active', isActive);
      const btn = node.querySelector('.tree-node-btn');
      if (btn) btn.setAttribute('aria-selected', Supdate tring(isActive));
    });

    // 2. Synchronize image preview on desktop
    previewPics.forEach((pic, i) => {
      pic.classList.toggle('is-active', i === index);
    });

    // 3. Update text details on desktop panel
    projCounter.textContent = data.num;
    projTitle.textContent = data.title;
    projTagline.textContent = data.tagline;
    projDesc.textContent = data.desc;
    projLink.href = data.link;
    projWindowTitle.textContent = data.windowTitle;

    // 4. Render tech pills on desktop panel
    projTech.innerHTML = '';
    data.tech.forEach((t) => {
      const pill = document.createElement('span');
      pill.className = 'tech-pill';
      pill.textContent = t;
      projTech.appendChild(pill);
    });
  }

  // Open the first project by default on load
  setProject(0);

  // Bind mouse, click, and keyboard interactions
  treeNodes.forEach((node, idx) => {
    const btn = node.querySelector('.tree-node-btn');

    // 90ms hover delay to prevent rapid flicking when moving cursor across the tree
    node.addEventListener('mouseenter', () => {
      clearTimeout(hoverTimeout);
      hoverTimeout = setTimeout(() => {
        setProject(idx);
      }, 90);
    });

    node.addEventListener('mouseleave', () => {
      clearTimeout(hoverTimeout);
    });

    // Click instantly switches (supports clicking node or button on desktop and touch on mobile)
    node.addEventListener('click', (e) => {
      if (e.target.closest('.mobile-project-drawer')) return;
      clearTimeout(hoverTimeout);
      setProject(idx);
    });

    if (btn) {
      btn.addEventListener('click', (e) => {
        clearTimeout(hoverTimeout);
        setProject(idx);
      });

      // Keyboard arrow navigation (ArrowUp/ArrowDown/ArrowLeft/ArrowRight)
      btn.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
          e.preventDefault();
          clearTimeout(hoverTimeout);
          const next = (idx + 1) % treeNodes.length;
          const nextBtn = treeNodes[next].querySelector('.tree-node-btn');
          if (nextBtn) nextBtn.focus();
          setProject(next);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
          e.preventDefault();
          clearTimeout(hoverTimeout);
          const prev = (idx - 1 + treeNodes.length) % treeNodes.length;
          const prevBtn = treeNodes[prev].querySelector('.tree-node-btn');
          if (prevBtn) prevBtn.focus();
          setProject(prev);
        }
      });
    }
  });

  // Upcoming slot toggle on mobile or tap
  if (upcomingSlot) {
    upcomingSlot.addEventListener('click', () => {
      upcomingSlot.classList.toggle('is-tapped');
    });
  }
}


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
