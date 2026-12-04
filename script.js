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
   4. PROJECTS SECTION: INTERACTIVE GIT-BRANCH TREE
   - Alternating git-branch tree navigator with live preview display.
   - 90ms hover delay to prevent rapid flicking on cursor movement.
   - Instant click activation and keyboard arrow (Up/Down/Left/Right) navigation.
   - Synchronizes desktop display and mobile expandable drawer states.
   - Interactive upcoming project slot tooltip.
   ========================================================================== */

const gitTree = document.querySelector('.git-tree');
const treeSvg = document.querySelector('.tree-svg');
const svgTrunk = document.querySelector('.svg-trunk');
const svgTrunkActive = document.querySelector('.svg-trunk-active');
const svgTwigs = document.querySelectorAll('.svg-twigs path');
const treeNodes = document.querySelectorAll('.tree-node');
const svgBranches = document.querySelectorAll('.svg-branch');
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

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeIndex = -1;
  let hoveredTarget = null;
  let hoveredFromTree = false;
  let hoverTimeout = null;
  let growTimer = null;

  // Compute exact SVG trunk length
  let trunkLength = 0;
  if (svgTrunk && typeof svgTrunk.getTotalLength === 'function') {
    trunkLength = svgTrunk.getTotalLength();
  }

  // Keeps the calm phosphor glow running along the full trunk across all branches by default
  function updateTrunkHighlight(index) {
    if (!svgTrunkActive || !trunkLength) return;
    svgTrunkActive.style.strokeDasharray = `${trunkLength}`;
    svgTrunkActive.style.strokeDashoffset = index === 'upcoming'
      ? `${Math.max(0, trunkLength - 24)}`
      : '0';
  }

  // Updates hover spotlight (scale + highlight + blur on surrounding projects) and active branches
  function applyHoverTarget(target, fromTree = false) {
    hoveredTarget = target;
    hoveredFromTree = fromTree && typeof target === 'number';

    if (gitTree) {
      gitTree.classList.toggle('has-project-hover', hoveredFromTree);
    }

    treeNodes.forEach((node, i) => {
      node.classList.toggle('is-hovered', hoveredFromTree && target === i);
    });

    svgBranches.forEach((branch, i) => {
      branch.classList.toggle('is-hovered', target === i);
    });

    svgTwigs.forEach((twig) => {
      const key = twig.dataset.twig;
      const isActiveTwig = key === String(activeIndex);
      const isHoveredTwig = target !== null && key === String(target);
      twig.classList.toggle('is-active', isActiveTwig);
      twig.classList.toggle('is-hovered', isHoveredTwig);
    });

    if (target === 'upcoming') {
      updateTrunkHighlight('upcoming');
      projectDisplay.classList.remove('is-highlighted');
    } else if (typeof target === 'number') {
      updateTrunkHighlight(target);
      projectDisplay.classList.add('is-highlighted');
    } else {
      updateTrunkHighlight(activeIndex);
      projectDisplay.classList.remove('is-highlighted');
    }
  }

  // Replays a live root-to-canopy tree growth animation
  function growTree() {
    if (prefersReducedMotion || !treeSvg || !svgTrunk || !trunkLength) return;

    clearTimeout(growTimer);
    if (gitTree) gitTree.classList.add('is-growing-prep');

    // Collect SVG paths and disable transitions for clean instant reset at root/forks
    const resetPath = (el) => {
      if (!el || typeof el.getTotalLength !== 'function') return 0;
      const len = el.getTotalLength();
      el.style.transition = 'none';
      el.style.strokeDasharray = `${len}`;
      el.style.strokeDashoffset = `${len}`;
      return len;
    };

    resetPath(svgTrunk);
    resetPath(svgTrunkActive);
    svgBranches.forEach((b) => resetPath(b));
    svgTwigs.forEach((t) => resetPath(t));

    // Flush styles so the reset state commits before animating upward
    void treeSvg.getBoundingClientRect();

    if (gitTree) gitTree.classList.remove('is-growing-prep');

    // 1. Trunk grows bottom-up from root to crown
    svgTrunk.style.transition = 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1) 0ms';
    svgTrunk.style.strokeDashoffset = '0';

    if (svgTrunkActive) {
      svgTrunkActive.style.transition = 'stroke-dashoffset 520ms cubic-bezier(0.22, 1, 0.36, 1) 0ms';
      svgTrunkActive.style.strokeDashoffset = '0';
    }

    // 2. Project branches sprout bottom-up right as the trunk reaches each fork
    const branchDelays = [300, 220, 140, 60];
    svgBranches.forEach((branch, idx) => {
      const delay = branchDelays[idx] ?? 160;
      branch.style.transition = `stroke-dashoffset 380ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, stroke 0.25s ease, stroke-width 0.25s ease, filter 0.25s ease`;
      branch.style.strokeDashoffset = '0';
    });

    // 3. Delicate twigs sprout along the canopy and root flares
    svgTwigs.forEach((twig) => {
      const key = twig.dataset.twig;
      let delay = 360;
      if (key === 'upcoming') delay = 40;
      else if (key === '3') delay = 180;
      else if (key === '2') delay = 250;
      else if (key === '1') delay = 320;
      else if (key === '0') delay = 390;

      twig.style.transition = `stroke-dashoffset 300ms cubic-bezier(0.22, 1, 0.36, 1) ${delay}ms, stroke 0.25s ease, filter 0.25s ease`;
      twig.style.strokeDashoffset = '0';
    });

    // Restore clean CSS hover/active transitions once full growth settles
    growTimer = setTimeout(() => {
      if (svgTrunkActive) svgTrunkActive.style.transition = '';
      svgBranches.forEach((b) => { b.style.transition = ''; });
      svgTwigs.forEach((t) => { t.style.transition = ''; });
    }, 760);
  }

  // Switches the active project across both desktop and mobile viewports
  function setProject(index) {
    if (index === activeIndex) return;
    const data = projectsData[index];
    if (!data) return;

    activeIndex = index;

    // 1. Synchronize active state on tree nodes + SVG curved branches + twigs
    treeNodes.forEach((node, i) => {
      const isActive = i === index;
      node.classList.toggle('is-active', isActive);
      const btn = node.querySelector('.tree-node-btn');
      if (btn) btn.setAttribute('aria-selected', String(isActive));
    });

    svgBranches.forEach((branch, i) => {
      branch.classList.toggle('is-active', i === index);
    });

    applyHoverTarget(hoveredTarget, hoveredFromTree);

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

  // Open the first project by default
  setProject(0);

  // Trigger live tree growth when hovering the tree container (re-grows every time!)
  if (gitTree) {
    gitTree.addEventListener('mouseenter', () => {
      growTree();
    });

    gitTree.addEventListener('mouseleave', () => {
      applyHoverTarget(null, false);
    });

    // Grow naturally on initial scroll into #projects
    if ('IntersectionObserver' in window) {
      let hasScrolledIn = false;
      new IntersectionObserver((entries) => {
        if (entries[0].isIntersecting && !hasScrolledIn) {
          hasScrolledIn = true;
          growTree();
        }
      }, { threshold: 0.25 }).observe(gitTree);
    }
  }

  // Highlight active tree limb and detail section when hovering the right panel directly
  projectDisplay.addEventListener('mouseenter', () => {
    applyHoverTarget(activeIndex, false);
  });

  projectDisplay.addEventListener('mouseleave', () => {
    applyHoverTarget(null, false);
  });

  // Bind mouse, click, and keyboard interactions on tree branches
  treeNodes.forEach((node, idx) => {
    const btn = node.querySelector('.tree-node-btn');

    if (btn) {
      btn.addEventListener('mouseenter', () => {
        applyHoverTarget(idx, true);
        clearTimeout(hoverTimeout);
        hoverTimeout = setTimeout(() => {
          setProject(idx);
        }, 90);
      });

      btn.addEventListener('mouseleave', () => {
        clearTimeout(hoverTimeout);
        applyHoverTarget(null, false);
      });

      btn.addEventListener('click', () => {
        clearTimeout(hoverTimeout);
        setProject(idx);
        applyHoverTarget(idx, false);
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

  // Upcoming seed hover & tap highlight
  if (upcomingSlot) {
    upcomingSlot.addEventListener('mouseenter', () => {
      applyHoverTarget('upcoming');
    });

    upcomingSlot.addEventListener('mouseleave', () => {
      applyHoverTarget(null);
    });

    upcomingSlot.addEventListener('click', () => {
      upcomingSlot.classList.toggle('is-tapped');
      applyHoverTarget(upcomingSlot.classList.contains('is-tapped') ? 'upcoming' : null);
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
