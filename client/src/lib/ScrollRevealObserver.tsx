import { useEffect } from "react";
import { useLocation } from "wouter";

export default function ScrollRevealObserver() {
  const [location] = useLocation();

  useEffect(() => {
    const selector = "[data-scroll-reveal]";
    const root = document.documentElement;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof IntersectionObserver === "undefined" || typeof MutationObserver === "undefined") {
      root.classList.remove("has-scroll-reveal");
      document.querySelectorAll<HTMLElement>(selector).forEach((element) => element.classList.add("is-revealed"));
      return;
    }

    root.classList.add("has-scroll-reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-revealed");
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -36px 0px" },
    );
    const observedElements = new WeakSet<HTMLElement>();
    const fallbackTimers = new Set<number>();
    let revealIndex = 0;

    const observeElements = (elements: Iterable<HTMLElement>) => {
      const newlyObserved: HTMLElement[] = [];
      const viewportHeight = window.innerHeight || root.clientHeight;

      for (const element of elements) {
        if (observedElements.has(element)) continue;
        observedElements.add(element);
        element.style.setProperty("--scroll-delay", `${(revealIndex++ % 3) * 70}ms`);
        const bounds = element.getBoundingClientRect();
        if (bounds.top < viewportHeight && bounds.bottom > 0) {
          element.classList.add("is-revealed");
        } else {
          observer.observe(element);
          newlyObserved.push(element);
        }
      }

      if (newlyObserved.length === 0) return;
      const fallbackTimer = window.setTimeout(() => {
        newlyObserved.forEach((element) => {
          element.classList.add("is-revealed");
          observer.unobserve(element);
        });
        fallbackTimers.delete(fallbackTimer);
      }, 2500);
      fallbackTimers.add(fallbackTimer);
    };

    observeElements(document.querySelectorAll<HTMLElement>(selector));

    // Property data can arrive after the initial loading view; register its new reveal nodes too.
    const mutationObserver = new MutationObserver((records) => {
      const addedElements = new Set<HTMLElement>();
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (!(node instanceof HTMLElement)) return;
          if (node.matches(selector)) addedElements.add(node);
          node.querySelectorAll<HTMLElement>(selector).forEach((element) => addedElements.add(element));
        });
      });
      observeElements(addedElements);
    });
    mutationObserver.observe(document.getElementById("root") ?? document.body, { childList: true, subtree: true });

    return () => {
      fallbackTimers.forEach((timer) => window.clearTimeout(timer));
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [location]);

  return null;
}
