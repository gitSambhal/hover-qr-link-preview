// Demo only. This imitates the extension so visitors can try the idea in the page.
(() => {
  const poster = document.getElementById("poster");
  const bar = document.getElementById("bar");
  const fill = document.getElementById("fill");
  const copy = document.getElementById("copy");
  const open = document.getElementById("open");
  const DWELL = 1000;
  let timer = null;
  let raf = null;

  function showBar() {
    bar.classList.add("show");
    poster.classList.add("found");
  }

  function hideBar() {
    bar.classList.remove("show");
    poster.classList.remove("found");
  }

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
    timer = setTimeout(showBar, DWELL);
  }

  function stop() {
    reset();
    setTimeout(() => {
      if (!bar.matches(":hover")) hideBar();
    }, 400);
  }

  poster.addEventListener("mouseenter", start);
  poster.addEventListener("mouseleave", stop);
  poster.addEventListener("focus", start);
  poster.addEventListener("blur", stop);
  bar.addEventListener("mouseleave", hideBar);
  // Touch screens: tap to show the bar
  poster.addEventListener("click", showBar);
  document.getElementById("close").addEventListener("click", hideBar);
  document.addEventListener("keydown", (ev) => {
    if (ev.key === "Escape") hideBar();
  });
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText("https://my-bank-secure-login.example.com/verify?id=48213").then(() => {
      copy.textContent = "Copied";
      setTimeout(() => (copy.textContent = "Copy"), 1500);
    });
  });
  open.addEventListener("click", () => {
    open.textContent = "Demo";
    setTimeout(() => (open.textContent = "Open"), 1500);
  });
})();
