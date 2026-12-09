(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reducedMotion) {
    document.documentElement.classList.add("js-animate");
  }

  // ---------- TEMA CLARO / OSCURO ----------
  const themeToggle = document.getElementById("themeToggle");
  const themeColorMeta = document.getElementById("themeColorMeta");
  const urlTheme = new URLSearchParams(window.location.search).get("theme");
  const savedTheme = urlTheme || localStorage.getItem("zc_web_theme");
  if (savedTheme === "dark" || savedTheme === "light") {
    document.documentElement.setAttribute("data-theme", savedTheme);
  }

  function syncThemeMeta() {
    const isDark = document.documentElement.getAttribute("data-theme") === "dark";
    themeToggle.setAttribute("aria-label", isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
    if (themeColorMeta) {
      themeColorMeta.setAttribute("content", isDark ? "#0D131F" : "#F7FAF8");
    }
  }
  syncThemeMeta();

  themeToggle.addEventListener("click", () => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("zc_web_theme", next);
    syncThemeMeta();
    void root.offsetHeight;
    requestAnimationFrame(() => root.classList.remove("theme-switching"));
  });

  // ---------- CABECERA Y MENÚ MÓVIL ----------
  const siteHeader = document.querySelector(".site-header");
  const menuToggle = document.getElementById("menuToggle");
  const mobileMenu = document.getElementById("mobileMenu");

  function closeMobileMenu({ restoreFocus = false } = {}) {
    menuToggle.setAttribute("aria-expanded", "false");
    mobileMenu.hidden = true;
    if (restoreFocus) menuToggle.focus();
  }

  menuToggle.addEventListener("click", () => {
    const open = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!open));
    mobileMenu.hidden = open;
  });

  mobileMenu.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => closeMobileMenu());
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !mobileMenu.hidden) {
      closeMobileMenu({ restoreFocus: true });
    }
  });

  window.addEventListener(
    "scroll",
    () => {
      if (siteHeader) {
        siteHeader.classList.toggle("is-scrolled", window.scrollY > 12);
      }
    },
    { passive: true }
  );

  // ---------- NAVEGACIÓN ACTIVA SEGÚN SECCIÓN ----------
  const navLinks = Array.from(document.querySelectorAll(".main-nav a[data-nav]"));
  const sections = navLinks
    .map((a) => document.getElementById(a.getAttribute("data-nav")))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            navLinks.forEach((link) => {
              link.classList.toggle("is-current", link.getAttribute("data-nav") === entry.target.id);
            });
          }
        });
      },
      { rootMargin: "-30% 0px -55% 0px" }
    );
    sections.forEach((sec) => navObserver.observe(sec));
  }

  // ---------- SHOWCASE DE CAPTURAS (WAI-ARIA TABS + PAGER) ----------
  const tabs = Array.from(document.querySelectorAll(".feature-item[role='tab']"));
  const shots = Array.from(document.querySelectorAll(".phone-shot"));
  const showcasePanel = document.getElementById("showcasePanel");
  const pagerStatus = document.getElementById("pagerStatus");
  const prevBtn = document.getElementById("prevShot");
  const nextBtn = document.getElementById("nextShot");

  const labels = {
    ficha: "Ficha territorial",
    rankings: "Ránkings",
    comparar: "Comparador",
    evolucion: "Evolución",
    favoritos: "Favoritos"
  };

  let currentIdx = 0;

  function activateScreen(index, { moveFocus = false } = {}) {
    currentIdx = (index + tabs.length) % tabs.length;
    const activeTab = tabs[currentIdx];
    const key = activeTab.getAttribute("data-screen");

    tabs.forEach((tab, idx) => {
      const isSelected = idx === currentIdx;
      tab.classList.toggle("is-active", isSelected);
      tab.setAttribute("aria-selected", String(isSelected));
      tab.setAttribute("tabindex", isSelected ? "0" : "-1");
    });

    shots.forEach((img) => {
      img.classList.toggle("is-active", img.getAttribute("data-shot") === key);
    });

    if (showcasePanel && activeTab.id) {
      showcasePanel.setAttribute("aria-labelledby", activeTab.id);
    }
    if (pagerStatus) {
      pagerStatus.textContent = `${currentIdx + 1} / ${tabs.length} · ${labels[key] || ""}`;
    }
    if (moveFocus) {
      activeTab.focus();
    }
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener("click", () => activateScreen(idx));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") {
        e.preventDefault();
        activateScreen(idx + 1, { moveFocus: true });
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
        e.preventDefault();
        activateScreen(idx - 1, { moveFocus: true });
      } else if (e.key === "Home") {
        e.preventDefault();
        activateScreen(0, { moveFocus: true });
      } else if (e.key === "End") {
        e.preventDefault();
        activateScreen(tabs.length - 1, { moveFocus: true });
      }
    });
  });

  if (prevBtn) prevBtn.addEventListener("click", () => activateScreen(currentIdx - 1));
  if (nextBtn) nextBtn.addEventListener("click", () => activateScreen(currentIdx + 1));

  // ---------- PROFUNDIDAD SUTIL DEL TELÉFONO EN PORTADA ----------
  const heroVisual = document.querySelector(".hero-visual");
  const heroPhone = document.querySelector(".hero-phone");
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (heroVisual && heroPhone && finePointer && !reducedMotion) {
    let targetX = 0;
    let targetY = 0;
    let currentX = 0;
    let currentY = 0;
    let rafId = null;

    function tick() {
      currentX += (targetX - currentX) * 0.12;
      currentY += (targetY - currentY) * 0.12;
      heroPhone.style.transform = `perspective(1200px) rotateX(${currentY.toFixed(2)}deg) rotateY(${currentX.toFixed(2)}deg)`;

      if (Math.abs(targetX - currentX) > 0.02 || Math.abs(targetY - currentY) > 0.02) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (targetX === 0 && targetY === 0) {
          heroPhone.style.transform = "";
        }
        rafId = null;
      }
    }

    heroVisual.addEventListener("pointermove", (e) => {
      const rect = heroVisual.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetX = nx * 5.0;
      targetY = -ny * 4.0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });

    heroVisual.addEventListener("pointerleave", () => {
      targetX = 0;
      targetY = 0;
      if (!rafId) rafId = requestAnimationFrame(tick);
    });
  }
})();
