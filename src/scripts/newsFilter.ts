const SITE_TITLE = "Aisai Marching Band BLOWING";
const BASE_PAGE_TITLE = "お知らせ";
const FOUR_DIGIT_YEAR = /^\d{4}$/;

const yearLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>("#yearNavList a[data-year]")
);
const postArea = document.querySelector<HTMLElement>(".post-area");
const posts = Array.from(document.querySelectorAll<HTMLElement>(".post-area > [data-year]"));
const headingEl = document.getElementById("newsListHeading");
const countEl = document.getElementById("newsListCount");
const resetLink = document.getElementById("newsResetLink") as HTMLAnchorElement | null;
const noPostsMessage = document.getElementById("noPostsMessage");
const noPostsResetLink = document.querySelector<HTMLAnchorElement>(".no-posts-reset");

const knownYears = new Set(
  yearLinks
    .map((link) => link.dataset.year)
    .filter((year): year is string => Boolean(year && year !== "all"))
);

function getYearFromUrl(search: string = window.location.search): string {
  return new URLSearchParams(search).get("year")?.trim() ?? "";
}

function isPlainLeftClick(event: MouseEvent): boolean {
  return (
    event.button === 0 &&
    !event.metaKey &&
    !event.ctrlKey &&
    !event.shiftKey &&
    !event.altKey &&
    !event.defaultPrevented
  );
}

export function applyYearFilter(rawYear: string): void {
  document.getElementById("news-year-filter-style")?.remove();
  if (!postArea) return;

  const year = rawYear.trim();

  if (year === "") {
    for (const post of posts) {
      post.hidden = false;
    }

    for (const link of yearLinks) {
      if (link.dataset.year === "all") {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    const visibleCount = posts.length;
    if (headingEl) headingEl.textContent = "すべてのお知らせ";
    if (countEl) countEl.textContent = `${visibleCount}件`;
    if (resetLink) resetLink.hidden = true;
    if (noPostsMessage) noPostsMessage.hidden = visibleCount > 0;
    document.title = `${BASE_PAGE_TITLE} - ${SITE_TITLE}`;
    delete document.documentElement.dataset.newsYear;
  } else if (knownYears.has(year)) {
    let visibleCount = 0;
    for (const post of posts) {
      const isMatch = post.dataset.year === year;
      post.hidden = !isMatch;
      if (isMatch) visibleCount++;
    }

    for (const link of yearLinks) {
      if (link.dataset.year === year) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    }

    if (headingEl) headingEl.textContent = `${year}年度のお知らせ`;
    if (countEl) countEl.textContent = `${visibleCount}件`;
    if (resetLink) resetLink.hidden = false;
    if (noPostsMessage) noPostsMessage.hidden = visibleCount > 0;
    document.title = `${year}年度のお知らせ - ${SITE_TITLE}`;
    document.documentElement.dataset.newsYear = year;
  } else {
    for (const post of posts) {
      post.hidden = true;
    }

    for (const link of yearLinks) {
      link.removeAttribute("aria-current");
    }

    if (FOUR_DIGIT_YEAR.test(year)) {
      if (headingEl) headingEl.textContent = `${year}年度のお知らせ`;
      document.title = `${year}年度のお知らせ - ${SITE_TITLE}`;
    } else {
      if (headingEl) headingEl.textContent = "該当する年度が見つかりません";
      document.title = `${BASE_PAGE_TITLE} - ${SITE_TITLE}`;
    }

    if (countEl) countEl.textContent = "0件";
    if (resetLink) resetLink.hidden = false;
    if (noPostsMessage) noPostsMessage.hidden = false;
    document.documentElement.dataset.newsYear = year;
  }

  document.documentElement.dataset.newsReady = "true";
}

function handleFilterLinkClick(event: MouseEvent): void {
  const link = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement) || !isPlainLeftClick(event)) return;

  event.preventDefault();
  const targetUrl = new URL(link.href, window.location.href);
  const nextYear = getYearFromUrl(targetUrl.search);
  const currentYear = getYearFromUrl(window.location.search);

  if (nextYear !== currentYear || window.location.search !== targetUrl.search) {
    window.history.pushState({ year: nextYear }, "", `${targetUrl.pathname}${targetUrl.search}`);
  }

  applyYearFilter(nextYear);
}

if (postArea) {
  for (const link of yearLinks) {
    link.addEventListener("click", handleFilterLinkClick);
  }
  resetLink?.addEventListener("click", handleFilterLinkClick);
  noPostsResetLink?.addEventListener("click", handleFilterLinkClick);

  window.addEventListener("popstate", () => {
    applyYearFilter(getYearFromUrl());
  });

  applyYearFilter(getYearFromUrl());
}
