const slider = document.getElementById("s");
const val = document.getElementById("val");

function show(sec) {
  val.textContent = Number(sec).toFixed(1);
}

chrome.storage.sync.get({ dwellSec: 3 }, ({ dwellSec }) => {
  slider.value = dwellSec;
  show(dwellSec);
});

slider.addEventListener("input", () => {
  show(slider.value);
  chrome.storage.sync.set({ dwellSec: Number(slider.value) });
});
