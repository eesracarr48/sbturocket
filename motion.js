/* SBTÜ Roket – hareket katmanı
   Kaydırınca kalkan roket, dönen kelime, beliren içerik, sayaçlar,
   sekmeli gösterim, zaman çizelgesi ve kart parlaması.
   "Hareketi azalt" ayarı açık olan ziyaretçilerde animasyonlar kapanır. */
(function () {
  const azHareket = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const dil = () => document.documentElement.lang === "en" ? "en" : "tr";

  /* ---------- Üst ilerleme çubuğu + küçülen menü ---------- */
  const cubuk = document.querySelector(".okuma-cubugu");
  const ust = document.querySelector("header.ust");

  /* ---------- Kaydırınca kalkan roket ---------- */
  const roket = document.getElementById("roket");
  const alev = document.getElementById("alev");
  const kollar = document.getElementById("kuleKollari");
  const duman = document.getElementById("kalkisDumani");
  const hero = document.querySelector(".hero");

  function kaydirmaGuncelle() {
    const y = window.scrollY;
    const h = document.documentElement.scrollHeight - innerHeight;
    if (cubuk) cubuk.style.transform = `scaleX(${h > 0 ? y / h : 0})`;
    if (ust) ust.classList.toggle("kucuk", y > 40);

    if (roket && hero && !azHareket) {
      const p = Math.min(1, Math.max(0, y / (hero.offsetHeight * 0.9)));   // 0 → 1
      const kalkis = Math.max(0, (p - 0.08) / 0.92);                     // kısa geri sayım
      const yukseklik = Math.pow(kalkis, 1.6) * 760;                     // hızlanarak yüksel
      roket.setAttribute("transform", `translate(1040 ${284 - yukseklik})`);
      if (alev) alev.setAttribute("opacity", p > 0.04 ? Math.min(1, p * 6) : 0);
      if (kollar) kollar.style.opacity = String(1 - Math.min(1, p * 5));
      if (duman) duman.setAttribute("opacity", Math.min(0.9, p * 4) * (1 - Math.max(0, p - 0.6)));
    }

    zamanGuncelle();
  }

  /* ---------- Dönen kelime ---------- */
  const donen = document.querySelector(".donen-kelime");
  if (donen && !azHareket) {
    let i = 0;
    setInterval(() => {
      const liste = (donen.dataset[dil() === "en" ? "kelimelerEn" : "kelimeler"] || "").split("|");
      if (!liste.length) return;
      i = (i + 1) % liste.length;
      donen.classList.add("cik");
      setTimeout(() => {
        donen.textContent = liste[i];
        donen.classList.remove("cik"); donen.classList.add("gir");
        requestAnimationFrame(() => requestAnimationFrame(() => donen.classList.remove("gir")));
      }, 350);
    }, 2400);
  }

  /* ---------- Kaydırınca belirme ---------- */
  const hedefler = [".misyon-ust > *", ".ayak", ".gosterim", ".proje", ".galeri-bas", ".guvenlik > *", ".kurallar li", ".adim-liste li", ".bas-satir", "h2.bolum", ".kart", ".etk",
    ".yazi-kart", ".zaman li", ".drive", ".katil-band", ".sayi", ".sutun"];
  const ogeler = document.querySelectorAll(hedefler.join(","));
  if (!azHareket && "IntersectionObserver" in window) {
    const gozcu = new IntersectionObserver(girdiler => {
      girdiler.forEach(g => { if (g.isIntersecting) { g.target.classList.add("gorundu"); gozcu.unobserve(g.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    ogeler.forEach(el => {
      if (el.closest(".rv") ) return;              // iç içe çift animasyon olmasın
      const kardesler = Array.from(el.parentElement.children);
      el.style.setProperty("--gecikme", (Math.min(kardesler.indexOf(el), 6) * 0.08) + "s");
      el.classList.add("rv");
      gozcu.observe(el);
    });
  }

  /* ---------- Sayıların sayarak artması ---------- */
  function say(el) {
    const hedef = parseInt(el.textContent.replace(/\D/g, ""), 10);
    if (!hedef || azHareket) return;
    const sonek = el.textContent.replace(/[\d.,\s]/g, "");
    const t0 = performance.now(), sure = 1200;
    (function adim(t) {
      const k = Math.min(1, (t - t0) / sure);
      el.textContent = Math.round(hedef * (1 - Math.pow(1 - k, 3))).toLocaleString("tr-TR") + sonek;
      if (k < 1) requestAnimationFrame(adim);
    })(t0);
  }
  if ("IntersectionObserver" in window) {
    const sg = new IntersectionObserver(g => g.forEach(x => {
      if (x.isIntersecting) { say(x.target); sg.unobserve(x.target); }
    }), { threshold: 0.6 });
    document.querySelectorAll(".sayi b").forEach(b => sg.observe(b));
  }

  /* ---------- Sekmeli gösterim (otomatik ilerler, üstüne gelince durur) ---------- */
  document.querySelectorAll(".gosterim").forEach(kap => {
    const sekmeler = Array.from(kap.querySelectorAll('[role="tab"]'));
    const sure = parseInt(kap.dataset.otomatik || "7000", 10);
    kap.style.setProperty("--sure", sure / 1000 + "s");
    let aktif = 0, zamanlayici = null, durdu = false, gorunuyor = false;

    function sec(n, odakla) {
      aktif = (n + sekmeler.length) % sekmeler.length;
      sekmeler.forEach((s, i) => {
        const panel = document.getElementById(s.getAttribute("aria-controls"));
        const secili = i === aktif;
        s.setAttribute("aria-selected", String(secili));
        s.tabIndex = secili ? 0 : -1;
        // ilerleme çubuğunu yeniden başlat
        const bar = s.querySelector(".ilerleme");
        if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
        if (panel) { panel.hidden = !secili; panel.classList.toggle("aktif", secili); }
      });
      if (odakla) sekmeler[aktif].focus();
      planla();
    }
    function planla() {
      clearTimeout(zamanlayici);
      if (!durdu && gorunuyor && !azHareket) zamanlayici = setTimeout(() => sec(aktif + 1), sure);
    }
    sekmeler.forEach((s, i) => {
      s.addEventListener("click", () => sec(i));
      s.addEventListener("keydown", e => {
        if (e.key === "ArrowDown" || e.key === "ArrowRight") { e.preventDefault(); sec(aktif + 1, true); }
        if (e.key === "ArrowUp" || e.key === "ArrowLeft") { e.preventDefault(); sec(aktif - 1, true); }
      });
    });
    kap.addEventListener("mouseenter", () => { durdu = true; kap.classList.add("duraklat"); clearTimeout(zamanlayici); });
    kap.addEventListener("mouseleave", () => { durdu = false; kap.classList.remove("duraklat"); sec(aktif); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(g => g.forEach(x => {
        gorunuyor = x.isIntersecting;
        if (gorunuyor) sec(aktif); else clearTimeout(zamanlayici);
      }), { threshold: 0.35 }).observe(kap);
    }
  });

  /* ---------- Zaman çizelgesi kaydırdıkça çizilir ---------- */
  const zaman = document.querySelector(".zaman");
  const noktalar = zaman ? Array.from(zaman.querySelectorAll("li")) : [];
  function zamanGuncelle() {
    if (!zaman) return;
    const r = zaman.getBoundingClientRect();
    const dikey = getComputedStyle(zaman).gridTemplateColumns.split(" ").length === 1;
    const p = Math.min(1, Math.max(0, (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35)));
    zaman.style.setProperty("--ilerleme", azHareket ? 1 : p);
    noktalar.forEach((li, i) => li.classList.toggle("gecti", azHareket || p >= (dikey ? i / noktalar.length : (i + 0.5) / noktalar.length)));
  }

  /* ---------- Kartlarda imleci izleyen parlama ---------- */
  document.querySelectorAll(".kart, .yazi-kart, .ayak, .proje").forEach(k => {
    k.addEventListener("pointermove", e => {
      const r = k.getBoundingClientRect();
      k.style.setProperty("--mx", (e.clientX - r.left) + "px");
      k.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  let bekliyor = false;
  addEventListener("scroll", () => {
    if (bekliyor) return; bekliyor = true;
    requestAnimationFrame(() => { kaydirmaGuncelle(); bekliyor = false; });
  }, { passive: true });
  addEventListener("resize", kaydirmaGuncelle);
  kaydirmaGuncelle();
})();
