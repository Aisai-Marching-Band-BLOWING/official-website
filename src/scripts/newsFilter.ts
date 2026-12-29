const SITE_TITLE = "Aisai Marching Band BLOWING";
const BASE_PAGE_TITLE = "お知らせ";
const FOUR_DIGIT_YEAR = /^\d{4}$/;

export interface NewsFilterState {
  year: string;
}

export type HistoryMode = "push" | "replace" | "none";

export interface UpdateFilterOptions {
  historyMode?: HistoryMode;
  focusTarget?: HTMLElement | null;
}

interface PostItem {
  el: HTMLElement;
  year: string;
}

interface FilterSummary {
  heading: string;
  countText: string;
  documentTitle: string;
}

const EMPTY_FILTER_STATE: NewsFilterState = { year: "" };

const yearLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>("#yearNavList a[data-year]")
);
const allChipLink = yearLinks.find((link) => link.dataset.year === "all") ?? null;
const postArea = document.querySelector<HTMLElement>(".post-area");
const postItems: PostItem[] = Array.from(
  document.querySelectorAll<HTMLElement>(".post-area > [data-year]"),
  (el) => ({ el, year: el.dataset.year ?? "" })
);
const headingEl = document.getElementById("newsListHeading");
const countEl = document.getElementById("newsListCount");
const resetLink = document.getElementById("newsResetLink") as HTMLAnchorElement | null;
const noPostsMessage = document.getElementById("noPostsMessage");
const globalResetLinks = Array.from(
  document.querySelectorAll<HTMLAnchorElement>("[data-filter-reset]")
);

const knownYears = new Set(
  yearLinks
    .map((link) => link.dataset.year)
    .filter((year): year is string => Boolean(year && year !== "all"))
);

// 1. State & URL
export function parseFilterFromUrl(search: string = window.location.search): NewsFilterState {
  return {
    year: new URLSearchParams(search).get("year")?.trim() ?? "",
  };
}

export function buildFilterUrl(
  state: NewsFilterState,
  pathname: string = window.location.pathname
): string {
  const params = new URLSearchParams();
  if (state.year !== "") {
    params.set("year", state.year);
  }
  const query = params.toString();
  return query ? `${pathname}?${query}` : pathname;
}

function hasActiveFilter(state: NewsFilterState): boolean {
  return state.year !== "";
}

function normalizeState(state: NewsFilterState): NewsFilterState {
  return {
    year: state.year.trim(),
  };
}

// 2. Matching & card rendering
function matchesFilter(item: PostItem, state: NewsFilterState): boolean {
  if (state.year !== "" && item.year !== state.year) return false;
  return true;
}

function renderPosts(state: NewsFilterState): number {
  let visibleCount = 0;
  for (const item of postItems) {
    const isMatch = matchesFilter(item, state);
    item.el.hidden = !isMatch;
    if (isMatch) visibleCount++;
  }
  return visibleCount;
}

// 3. Facet control sync
function renderYearChips(state: NewsFilterState): void {
  const activeChipValue =
    state.year === "" ? "all" : knownYears.has(state.year) ? state.year : null;

  for (const link of yearLinks) {
    if (activeChipValue !== null && link.dataset.year === activeChipValue) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
}

// 4. Summary, title & a11y
function buildSummary(state: NewsFilterState, visibleCount: number): FilterSummary {
  const countText = `${visibleCount}件`;

  if (state.year === "") {
    return {
      heading: "すべてのお知らせ",
      countText,
      documentTitle: `${BASE_PAGE_TITLE} - ${SITE_TITLE}`,
    };
  }

  if (knownYears.has(state.year) || FOUR_DIGIT_YEAR.test(state.year)) {
    return {
      heading: `${state.year}年度のお知らせ`,
      countText,
      documentTitle: `${state.year}年度のお知らせ - ${SITE_TITLE}`,
    };
  }

  return {
    heading: "該当する年度が見つかりません",
    countText,
    documentTitle: `${BASE_PAGE_TITLE} - ${SITE_TITLE}`,
  };
}

function setTextIfChanged(el: Element | null, nextText: string): void {
  if (el && el.textContent !== nextText) {
    el.textContent = nextText;
  }
}

function renderSummary(state: NewsFilterState, visibleCount: number): void {
  const { heading, countText, documentTitle } = buildSummary(state, visibleCount);
  setTextIfChanged(headingEl, heading);
  setTextIfChanged(countEl, countText);
  if (document.title !== documentTitle) {
    document.title = documentTitle;
  }
  if (resetLink) {
    resetLink.hidden = !hasActiveFilter(state);
  }
  if (noPostsMessage) {
    noPostsMessage.hidden = visibleCount > 0;
  }
}

// 5. History, focus & event orchestration
export function applyFilter(rawState: NewsFilterState): void {
  document.getElementById("news-filter-style")?.remove();
  if (!postArea) return;

  const state = normalizeState(rawState);
  const visibleCount = renderPosts(state);
  renderYearChips(state);
  renderSummary(state, visibleCount);

  if (hasActiveFilter(state)) {
    document.documentElement.dataset.newsFilter = "active";
  } else {
    delete document.documentElement.dataset.newsFilter;
  }
  document.documentElement.dataset.newsReady = "true";
}

export function updateFilter(
  rawNextState: NewsFilterState,
  { historyMode = "push", focusTarget = null }: UpdateFilterOptions = {}
): void {
  const nextState = normalizeState(rawNextState);

  if (historyMode !== "none") {
    const nextUrl = buildFilterUrl(nextState);
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (nextUrl !== currentUrl) {
      if (historyMode === "push") {
        window.history.pushState(nextState, "", nextUrl);
      } else {
        window.history.replaceState(nextState, "", nextUrl);
      }
    }
  }

  applyFilter(nextState);
  focusTarget?.focus();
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

function handleYearChipClick(event: MouseEvent): void {
  const link = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement) || !isPlainLeftClick(event)) return;

  event.preventDefault();
  const clickedYear = link.dataset.year ?? "";
  const currentState = parseFilterFromUrl();
  const nextYear = clickedYear === "all" ? "" : clickedYear;

  updateFilter({ ...currentState, year: nextYear }, { historyMode: "push" });
}

function handleGlobalResetClick(event: MouseEvent): void {
  const link = event.currentTarget;
  if (!(link instanceof HTMLAnchorElement) || !isPlainLeftClick(event)) return;

  event.preventDefault();
  updateFilter(EMPTY_FILTER_STATE, {
    historyMode: "push",
    focusTarget: allChipLink,
  });
}

if (postArea) {
  for (const link of yearLinks) {
    link.addEventListener("click", handleYearChipClick);
  }
  for (const link of globalResetLinks) {
    link.addEventListener("click", handleGlobalResetClick);
  }

  window.addEventListener("popstate", () => {
    updateFilter(parseFilterFromUrl(), { historyMode: "none" });
  });

  window.addEventListener("pageshow", (event) => {
    if (event.persisted) {
      updateFilter(parseFilterFromUrl(), { historyMode: "none" });
    }
  });

  updateFilter(parseFilterFromUrl(), { historyMode: "none" });
}
