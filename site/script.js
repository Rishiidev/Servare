(() => {
  const APP = "https://servare-omega.vercel.app";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
  document.getElementById("y").textContent = new Date().getFullYear();

  // reveal on scroll (content stays visible if JS or the observer is unavailable)
  const rv = $$(".rv");
  if (!("IntersectionObserver" in window) || reduce) rv.forEach((e) => e.classList.add("in"));
  else {
    setTimeout(() => rv.forEach((e) => e.classList.add("in")), 5000);
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    rv.forEach((e, i) => { e.style.transitionDelay = `${(i % 3) * 70}ms`; io.observe(e); });
  }

  // live demo: the real app (separate demo build, own storage, resets on reload), loaded after the page is idle
  const frame = $("#demo"), screen = $("#screen");
  const loadDemo = () => { if (frame && !frame.src) { frame.addEventListener("load", () => screen.classList.add("loaded"), { once: true }); frame.src = frame.dataset.src; } };
  if (document.readyState === "complete") setTimeout(loadDemo, 300); else addEventListener("load", () => setTimeout(loadDemo, 300));

  // scroll-driven story: the sticky phone follows the active step
  const steps = $$(".step"), imgs = $$("#stack img");
  if (steps.length && "IntersectionObserver" in window) {
    const so = new IntersectionObserver((es) => es.forEach((e) => {
      if (!e.isIntersecting) return;
      steps.forEach((s) => s.classList.toggle("on", s === e.target));
      imgs.forEach((i) => i.classList.toggle("on", i.dataset.k === e.target.dataset.img));
    }), { rootMargin: "-42% 0px -42% 0px" });
    steps.forEach((s) => so.observe(s));
    steps[0].classList.add("on");
  }

  // calculators (+ deep links that pre-fill the app)
  const num = (id) => parseFloat(String($("#" + id).value).replace(/[^\d.]/g, "")) || 0;
  function saveCalc() {
    const goal = num("s-goal"), months = Math.max(1, num("s-months"));
    const days = months * 30.44, perDay = goal / days;
    $("#s-day").textContent = goal > 0 ? `${inr(perDay)} a day` : "Enter a target";
    $("#s-more").textContent = goal > 0 ? `That’s about ${inr(perDay * 7)} a week or ${inr(goal / months)} a month.` : "";
    const name = encodeURIComponent($("#s-name").value.trim() || "My goal");
    $("#s-cta").href = `${APP}/savings/?newGullak=1&name=${name}&target=${Math.round(goal)}&days=${Math.round(days)}`;
  }
  function debtCalc() {
    const P = num("d-total"), pay = num("d-pay"), rate = num("d-rate") / 100 / 12;
    let months = null, interest = 0, msg = "";
    if (P > 0 && pay > 0) {
      if (rate === 0) months = Math.ceil(P / pay);
      else if (pay <= P * rate) msg = "Your payment doesn’t even cover the interest. Raise it a little.";
      else months = Math.ceil(-Math.log(1 - (rate * P) / pay) / Math.log(1 + rate));
      if (months) interest = Math.max(0, pay * months - P);
    }
    const out = $("#d-when"), more = $("#d-more");
    if (months) {
      const d = new Date(); d.setMonth(d.getMonth() + months);
      const y = Math.floor(months / 12), m = months % 12;
      out.textContent = months <= 24 ? `${months} month${months > 1 ? "s" : ""}` : `${y} yrs${m ? ` ${m} mo` : ""}`;
      more.textContent = `Debt-free around ${d.toLocaleString("en-IN", { month: "long", year: "numeric" })}.${rate ? ` Roughly ${inr(interest)} of that is interest.` : ""}`;
    } else { out.textContent = P > 0 ? "Hmm…" : "Enter amounts"; more.textContent = msg; }
    $("#d-cta").href = `${APP}/records/?add=owe&amount=${Math.round(P)}`;
  }
  $$("#c-save input").forEach((i) => i.addEventListener("input", saveCalc));
  $$("#c-debt input").forEach((i) => i.addEventListener("input", debtCalc));
  saveCalc(); debtCalc();

  // QR (desktop): opens the app on a phone
  try { const qr = qrcode(0, "M"); qr.addData(APP); qr.make(); $("#qr").innerHTML = qr.createSvgTag({ cellSize: 6, margin: 0, scalable: true }); } catch { /* QR is optional */ }

  // device-aware install steps
  const ua = navigator.userAgent;
  document.body.classList.add(/iPhone|iPad|iPod/i.test(ua) ? "os-ios" : /Android/i.test(ua) ? "os-android" : "os-desktop");

  // a little coin burst on the main button (first hover/focus)
  const cta = $("#cta-main");
  if (cta && !reduce) {
    let done = false;
    const burst = () => {
      if (done) return; done = true;
      const r = cta.getBoundingClientRect();
      for (let i = 0; i < 12; i++) {
        const c = document.createElement("span"); c.className = "coin"; c.textContent = "₹";
        c.style.left = r.left + r.width * (0.15 + Math.random() * 0.7) + "px"; c.style.top = r.top + 4 + "px";
        c.style.setProperty("--dx", (Math.random() * 120 - 60) + "px"); c.style.setProperty("--r", (Math.random() * 540 - 270) + "deg");
        c.style.animationDelay = i * 40 + "ms"; document.body.appendChild(c); setTimeout(() => c.remove(), 1500);
      }
    };
    cta.addEventListener("pointerenter", burst); cta.addEventListener("focus", burst);
  }
})();
