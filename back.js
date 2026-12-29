// v257: coming back from a case study (the browser's Back, or "All work") must not show the loading screen again.
// This runs before the page is first drawn: it marks the visit, so os.js opens Work at once and the 3D room loads behind it.
(() => {
  try {
    const u = new URL(location.href), type = performance.getEntriesByType("navigation")[0]?.type, seen = sessionStorage.getItem("sjToCase");
    const back = type === "back_forward" && history.state && history.state.sjDesktop && seen;
    let fromCase = false; if (document.referrer) { const r = new URL(document.referrer); fromCase = r.origin === location.origin && r.pathname.startsWith("/work/"); }
    const link = u.searchParams.get("open") === "work" && fromCase && type !== "reload" && type !== "back_forward";
    if (!back && !link) return;
    window.__returning = window.__skippedDesk = true; document.documentElement.classList.add("returning");
    sessionStorage.removeItem("sjToCase"); u.searchParams.delete("open"); history.replaceState(null, "", u);
  } catch (_) {}
})();
