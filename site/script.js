// Reveal-on-scroll (no-op when reduced motion is requested or IntersectionObserver is unavailable).
(() => {
  document.getElementById("y").textContent = new Date().getFullYear();
  const els = document.querySelectorAll(".rv");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) { els.forEach((e) => e.classList.add("in")); return; }
  // safety net: never leave content hidden if the observer is slow
  setTimeout(() => els.forEach((e) => e.classList.add("in")), 4000);
  const io = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
  els.forEach((e, i) => { e.style.transitionDelay = `${(i % 3) * 70}ms`; io.observe(e); });
})();
