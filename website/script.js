// Demo only. This imitates the extension so visitors can try the idea in the page.
(() => {
  const poster = document.getElementById("poster");
  const card = document.getElementById("card");
  const fill = document.getElementById("fill");
  const copy = document.getElementById("copy");
  const open = document.getElementById("open");
  const DWELL = 1500;
  let timer = null;
  let raf = null;

  function reset() {
    clearTimeout(timer);
    cancelAnimationFrame(raf);
    fill.style.width = "0";
  }

  function start() {
    reset();
    const t0 = performance.now();
    const tick = (now) => {
      fill.style.width = Math.min(100, ((now - t0) / DWELL) * 100) + "%";
      if (now - t0 < DWELL) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    timer = setTimeout(() => card.classList.add("show"), DWELL);
  }

  function stop() {
    reset();
    setTimeout(() => {
      if (!card.matches(":hover")) card.classList.remove("show");
    }, 400);
  }

  poster.addEventListener("mouseenter", start);
  poster.addEventListener("mouseleave", stop);
  card.addEventListener("mouseleave", () => card.classList.remove("show"));
  poster.addEventListener("focus", start);
  poster.addEventListener("blur", stop);
  // Touch screens: tap to show the card
  poster.addEventListener("click", () => card.classList.add("show"));
  document.getElementById("close").addEventListener("click", () => card.classList.remove("show"));
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText("https://example.com/spring-street-food-festival/tickets").then(() => {
      copy.textContent = "Copied";
      setTimeout(() => (copy.textContent = "Copy"), 1500);
    });
  });
  open.addEventListener("click", () => {
    open.textContent = "Demo only";
    setTimeout(() => (open.textContent = "Open link"), 1500);
  });
})();
