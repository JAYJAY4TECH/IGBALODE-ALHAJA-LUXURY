document.addEventListener("contextmenu", function (e) {
  e.preventDefault();
});

document.addEventListener("dragstart", function (e) {
  if (e.target && e.target.tagName === "IMG") e.preventDefault();
});

document.addEventListener("keydown", function (e) {
  var key = (e.key || "").toLowerCase();
  var mod = e.ctrlKey || e.metaKey;

  if (mod && key === "u") e.preventDefault();
  if (mod && key === "s") e.preventDefault();
  if (mod && key === "p") e.preventDefault();
  if (mod && e.shiftKey && ["i", "j", "c"].indexOf(key) !== -1) e.preventDefault();
  if (e.key === "F12") e.preventDefault();
});