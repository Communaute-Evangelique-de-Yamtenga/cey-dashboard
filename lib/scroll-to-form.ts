export function scrollToEditForm(id: string) {
  requestAnimationFrame(() => {
    const form = document.getElementById(id);
    const container = document.querySelector<HTMLElement>(".main-content");
    if (!form || !container) return;

    const top = form.getBoundingClientRect().top -
      container.getBoundingClientRect().top +
      container.scrollTop -
      20;

    container.scrollTo({ top, behavior: "smooth" });
  });
}
