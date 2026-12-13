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

  document.addEventListener("click", (e) => {
    if (!mobileMenu.hidden && !mobileMenu.contains(e.target) && !menuToggle.contains(e.target)) {
      closeMobileMenu();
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
    sucesos: "Sucesos y alertas",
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

  // ---------- MAPA VECTORIAL INTERACTIVO POR PROVINCIAS (SEGURIDAD) ----------
  const mapStage = document.getElementById("heroMapStage");
  const mapSvg = document.getElementById("heroMapSvg");
  const provincesLayer = document.getElementById("mapProvincesLayer");
  const mapCard = document.getElementById("mapFloatingCard");
  const mapCardFlag = document.getElementById("mapCardFlag");
  const mapCardName = document.getElementById("mapCardName");
  const mapCardScore = document.getElementById("mapCardScore");
  const mapCardPrice = document.getElementById("mapCardPrice");

  if (mapStage && mapSvg && provincesLayer && window.ZC_MAP_PROVINCES) {
    const SVG_NS = "http://www.w3.org/2000/svg";
    const provinces = window.ZC_MAP_PROVINCES;
    const defaultIdx = Math.max(0, provinces.findIndex((p) => p.id === "28"));
    const scrollTourIds = ["28", "08", "46", "41", "15", "35"];
    const scrollTour = scrollTourIds
      .map((id) => provinces.findIndex((p) => p.id === id))
      .filter((i) => i >= 0);

    let activeIdx = defaultIdx;
    let lastUserTouch = 0;
    const pathEls = [];

    function scoreColor(nota, isDark) {
      if (nota >= 7.0) return isDark ? "#10CD88" : "#049636";
      if (nota >= 6.0) return isDark ? "#8EE01E" : "#5CA808";
      if (nota >= 5.0) return isDark ? "#FFC61C" : "#E07A00";
      if (nota >= 3.8) return isDark ? "#FF8A2A" : "#EB4C08";
      return isDark ? "#FF5C5C" : "#DC1C1C";
    }

    function paintProvinces() {
      const isDark = document.documentElement.getAttribute("data-theme") === "dark";
      for (let i = 0; i < provinces.length; i++) {
        if (pathEls[i]) {
          pathEls[i].setAttribute("fill", scoreColor(provinces[i].nota, isDark));
        }
      }
    }

    function formatScore(n) {
      return Number(n).toFixed(1).replace(".", ",") + "/10";
    }

    function updateFloatingCard(idx) {
      if (!mapCard) return;
      if (idx < 0 || !provinces[idx]) {
        mapCard.classList.add("is-hidden");
        return;
      }
      const item = provinces[idx];
      mapCard.classList.remove("is-hidden");
      if (mapCardFlag) {
        mapCardFlag.src = `assets/flags/provincias/${item.id}.png`;
      }
      mapCardName.textContent = item.name;
      mapCardScore.textContent = formatScore(item.nota);
      mapCardPrice.textContent = "Seguridad";

      mapCard.classList.remove("is-low", "is-mid", "is-high");
      if (item.nota < 5.0) {
        mapCard.classList.add("is-low");
      } else if (item.nota < 6.5) {
        mapCard.classList.add("is-mid");
      } else {
        mapCard.classList.add("is-high");
      }

      const stageW = mapStage.clientWidth || 560;
      const stageH = mapStage.clientHeight || 436;
      const cardW = mapCard.offsetWidth || 210;
      const cardH = mapCard.offsetHeight || 38;
      const rawX = item.cx * stageW;
      const clampedX = Math.max(cardW / 2 + 8, Math.min(stageW - cardW / 2 - 8, rawX));
      const rawY = item.cy * stageH;
      const clampedY = Math.max(cardH + 52, Math.min(stageH - 12, rawY));

      mapCard.style.left = `${clampedX.toFixed(1)}px`;
      mapCard.style.top = `${clampedY.toFixed(1)}px`;
    }

    function setActiveProvince(idx) {
      if (idx >= provinces.length || idx === activeIdx) return;
      if (activeIdx >= 0 && pathEls[activeIdx]) {
        pathEls[activeIdx].classList.remove("is-active");
      }
      activeIdx = idx;
      if (activeIdx >= 0 && pathEls[activeIdx]) {
        const el = pathEls[activeIdx];
        el.classList.add("is-active");
        provincesLayer.appendChild(el);
        mapSvg.classList.add("has-active");
      } else {
        mapSvg.classList.remove("has-active");
      }
      updateFloatingCard(activeIdx);
    }

    const frag = document.createDocumentFragment();
    for (let i = 0; i < provinces.length; i++) {
      const p = provinces[i];
      const path = document.createElementNS(SVG_NS, "path");
      path.setAttribute("d", p.d);
      path.setAttribute("fill-rule", "evenodd");
      path.setAttribute("class", "prov-path");
      path.setAttribute("data-idx", String(i));
      path.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "mouse") return;
        lastUserTouch = Date.now();
        setActiveProvince(i);
      });
      pathEls.push(path);
      frag.appendChild(path);
    }
    provincesLayer.appendChild(frag);
    paintProvinces();

    let touchStartX = 0;
    let touchStartY = 0;
    let touchMoved = false;

    mapSvg.addEventListener("pointerdown", (e) => {
      if (e.pointerType === "mouse") {
        if (e.target && e.target.classList && e.target.classList.contains("prov-path")) {
          const idx = Number(e.target.getAttribute("data-idx"));
          if (!Number.isNaN(idx)) {
            lastUserTouch = Date.now();
            setActiveProvince(idx);
          }
        }
        return;
      }
      touchStartX = e.clientX;
      touchStartY = e.clientY;
      touchMoved = false;
    });

    mapSvg.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse") {
        if (Math.hypot(e.clientX - touchStartX, e.clientY - touchStartY) > 10) {
          touchMoved = true;
        }
        return;
      }
      if (!e.target || !e.target.classList || !e.target.classList.contains("prov-path")) {
        lastUserTouch = Date.now();
        setActiveProvince(-1);
      }
    });

    mapSvg.addEventListener("pointerup", (e) => {
      if (e.pointerType === "mouse" || touchMoved) return;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      if (hit && hit.classList && hit.classList.contains("prov-path")) {
        const idx = Number(hit.getAttribute("data-idx"));
        if (!Number.isNaN(idx)) {
          lastUserTouch = Date.now();
          setActiveProvince(idx);
        }
      }
    });

    mapSvg.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      lastUserTouch = Date.now();
      setActiveProvince(-1);
    });

    const isFinePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (isFinePointer) {
      window.addEventListener(
        "scroll",
        () => {
          if (!scrollTour.length || Date.now() - lastUserTouch < 2500) return;
          const y = window.scrollY;
          if (y > 420) return;
          const step = Math.min(scrollTour.length - 1, Math.floor((y / 320) * scrollTour.length));
          setActiveProvince(scrollTour[step]);
        },
        { passive: true }
      );
    }

    themeToggle.addEventListener("click", () => requestAnimationFrame(paintProvinces));
    window.addEventListener("resize", () => updateFloatingCard(activeIdx));

    // Highlight Madrid initially
    if (pathEls[defaultIdx]) {
      pathEls[defaultIdx].classList.add("is-active");
      provincesLayer.appendChild(pathEls[defaultIdx]);
      mapSvg.classList.add("has-active");
    }
    updateFloatingCard(activeIdx);
  }
})();
