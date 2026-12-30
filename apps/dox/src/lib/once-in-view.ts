/**
 * Runs `start` once, when `el` first comes into view, so what it loads is no part of the page's
 * first load. A host with no `IntersectionObserver` runs it at once.
 */
export function onceInView(
  el: Element,
  start: () => void,
  rootMargin = "0px",
): void {
  if (!("IntersectionObserver" in window)) {
    start();
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      start();
    },
    { rootMargin },
  );
  observer.observe(el);
}
