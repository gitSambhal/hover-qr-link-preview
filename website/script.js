// Demo only. This imitates the extension so visitors can try the idea in the page.
(() => {
  const poster = document.getElementById("poster");
  const card = document.getElementById("card");
  const fill = document.getElementById("fill");
  const copy = document.getElementById("copy");
  const open = document.getElementById("open");
  const DWELL = 1000;
  let timer = null;
  let raf = null;

  function showCard() {
    card.classList.add("show");
    poster.classList.add("found");
  }

  function hideCard() {
    card.classList.remove("show");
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
    timer = setTimeout(showCard, DWELL);
  }

  function stop() {
    reset();
    setTimeout(() => {
      if (!card.matches(":hover")) hideCard();
    }, 400);
  }

  poster.addEventListener("mouseenter", start);
  poster.addEventListener("mouseleave", stop);
  card.addEventListener("mouseleave", hideCard);
  poster.addEventListener("focus", start);
  poster.addEventListener("blur", stop);
  // Touch screens: tap to show the card
  poster.addEventListener("click", showCard);
  document.getElementById("close").addEventListener("click", hideCard);
  copy.addEventListener("click", () => {
    navigator.clipboard.writeText("https://example.com/spring-street-food-festival/tickets").then(() => {
      copy.textContent = "Copied";
      setTimeout(() => (copy.textContent = "Copy"), 1500);
    });
  });
  open.addEventListener("click", () => {
    open.textContent = "Demo";
    setTimeout(() => (open.textContent = "Open"), 1500);
  });
})();
