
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

  // Page load status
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

  // Safety fallback: ensure screen is dismissed even if slow network
  setTimeout(dismissLoader, 4000);
}


const links = document.querySelectorAll('.nav-elements a');
const sections = document.querySelectorAll('#home, #about, #skills, #projects, #contact');
const navBar = document.querySelector('.nav-bar');
const navToggle = document.getElementById('nav-toggle');
const compact = window.matchMedia('(max-width: 1100px)');

/* ---- mobile menu toggle ---- */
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

// Highlight the nav link of the section under a reference line.
// Desktop: the middle of the screen (as before). Small screens: just below
// the fixed nav, because sections are short there.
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
  requestAnimationFrame(() => { updateActiveLink(); ticking = false; });
}

window.addEventListener('scroll', onScroll, { passive: true });
window.addEventListener('resize', onScroll);
updateActiveLink();


/* ---- restore scroll position on reload ---- */
if ('scrollRestoration' in history) {
  history.scrollRestoration = 'auto';
}

/* ---- back to top smooth navigation ---- */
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


/* ---- performance: pause the 3D cube animation while it is off-screen ---- */
const boxes = document.querySelector('.boxes');
if (boxes && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    boxes.classList.toggle('is-offscreen', !entries[0].isIntersecting);
  }, { rootMargin: '100px' }).observe(boxes);
}


/* ---- interactive projects showcase switcher ---- */
const projectNavItems = document.querySelectorAll('.project-nav-item');
const projectDisplay = document.getElementById('p-panel');
const projCounter = document.getElementById('proj-counter');
const projTitle = document.getElementById('proj-title');
const projTagline = document.getElementById('proj-tagline');
const projDesc = document.getElementById('proj-desc');
const projTech = document.getElementById('proj-tech');
const projLink = document.getElementById('proj-link');
const projWindowTitle = document.getElementById('proj-window-title');
const previewPics = document.querySelectorAll('.preview-pic');

if (projectNavItems.length && projectDisplay) {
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
      num: '02 / 04 · wishfor/',
      title: 'Wishfor',
      tagline: 'a quiet room where everyone wears a mask.',
      desc: 'An anonymous peer sanctuary where anyone can share whatever weighs on them without judgment, tracking, or identity exposure.',
      tech: ['Next.js 14', 'TypeScript 5', 'Tailwind CSS', 'Web Audio API', 'Node.js crypto'],
      link: 'https://github.com/amrit978/Wishfor',
      windowTitle: 'wishfor.sanctuary'
    },
    {
      num: '03 / 04 · tipcalculator/',
      title: 'Tip Calculator',
      tagline: 'real-time bill splitting with dark mode.',
      desc: 'A sleek single-page tip calculator featuring instant real-time bill calculations, custom tipping percentages, and responsive dark mode.',
      tech: ['HTML5', 'CSS3', 'JavaScript'],
      link: 'https://github.com/amrit978/Tip-Calculator',
      windowTitle: 'tip-calculator.web'
    },
    {
      num: '04 / 04 · expensetracker/',
      title: 'Expense Tracker',
      tagline: 'know where your money goes.',
      desc: 'A personal finance web app to record, categorize, and review expenses with date filters and visual budget breakdowns.',
      tech: ['Python', 'Flask', 'SQLite', 'Jinja2', 'HTML5', 'CSS3'],
      link: 'https://github.com/amrit978/Expense-Tracker',
      windowTitle: 'expense-tracker.py'
    }
  ];

  let activeIndex = 0;

  function setProject(index) {
    if (index === activeIndex) return;
    const data = projectsData[index];
    if (!data) return;

    activeIndex = index;

    // 1. Instant nav active state
    projectNavItems.forEach((btn, i) => {
      const isActive = i === index;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    // 2. Instant image switch (preloaded, 0ms latency)
    previewPics.forEach((pic, i) => {
      pic.classList.toggle('is-active', i === index);
    });

    // 3. Instant data update
    projCounter.textContent = data.num;
    projTitle.textContent = data.title;
    projTagline.textContent = data.tagline;
    projDesc.textContent = data.desc;
    projLink.href = data.link;
    projWindowTitle.textContent = data.windowTitle;

    // Render tech pills
    projTech.innerHTML = '';
    data.tech.forEach((t) => {
      const pill = document.createElement('span');
      pill.className = 'tech-pill';
      pill.textContent = t;
      projTech.appendChild(pill);
    });
  }

  projectNavItems.forEach((btn, idx) => {
    btn.addEventListener('click', () => setProject(idx));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        e.preventDefault();
        const next = (idx + 1) % projectNavItems.length;
        projectNavItems[next].focus();
        setProject(next);
      } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const prev = (idx - 1 + projectNavItems.length) % projectNavItems.length;
        projectNavItems[prev].focus();
        setProject(prev);
      }
    });
  });
}


/* ---- rotating quotes below contact tagline ---- */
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



