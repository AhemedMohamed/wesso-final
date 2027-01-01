document.addEventListener("DOMContentLoaded", () => {
  const img = document.querySelector(".card-frame img");
  if (!img) return;
  img.addEventListener("error", () => {
    img.closest(".card-frame")?.setAttribute("data-missing-image", "true");
  });
});
