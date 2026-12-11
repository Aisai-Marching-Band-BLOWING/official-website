import { expect, test, type Page } from "@playwright/test";

function attachRuntimeErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    const locationUrl = message.location().url;
    const currentOrigin = page.url().startsWith("http")
      ? new URL(page.url()).origin
      : "";
    const isExternalResourceError =
      text.includes("Failed to load resource") &&
      Boolean(locationUrl) &&
      /^https?:\/\//.test(locationUrl) &&
      (!currentOrigin || !locationUrl.startsWith(currentOrigin));

    if (!isExternalResourceError) {
      consoleErrors.push(locationUrl ? `${text} (${locationUrl})` : text);
    }
  });

  return { pageErrors, consoleErrors };
}

const EVENT_PAGE_PATH = "/event/2026-ama-ensemble-contest/";
const EVENT_PAGE_URL_REGEX = /\/event\/2026-ama-ensemble-contest\/?$/;

test.describe("BLOWING Official Site Navigation to Ensemble Page", () => {
  test("displays the ensemble contest banner near the top of / without overflow and navigates to the event page", async ({
    page,
  }) => {
    await page.goto("/");

    const overflowMetrics = await page.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }));
    expect(overflowMetrics.scrollWidth).toBeLessThanOrEqual(
      overflowMetrics.innerWidth,
    );

    const firstMainSection = page.locator("main > section").first();
    await expect(firstMainSection).toHaveClass(/ensemble-banner-section/);

    const bannerSectionStyles = await firstMainSection.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        borderTopColor: s.borderTopColor,
        borderTopWidth: s.borderTopWidth,
        borderBottomColor: s.borderBottomColor,
        borderBottomWidth: s.borderBottomWidth,
        backgroundImage: s.backgroundImage,
      };
    });
    expect(bannerSectionStyles.borderTopColor).toBe("rgb(184, 132, 34)");
    expect(bannerSectionStyles.borderBottomColor).toBe("rgb(184, 132, 34)");
    expect(bannerSectionStyles.borderTopWidth).toBe("4px");
    expect(bannerSectionStyles.borderBottomWidth).toBe("4px");
    expect(bannerSectionStyles.backgroundImage).toContain("linear-gradient");

    const bannerLink = firstMainSection.locator("a.ensemble-banner");
    await expect(bannerLink).toBeVisible();
    await expect(bannerLink).toHaveAttribute("href", EVENT_PAGE_PATH);
    await expect(bannerLink).toContainText("特設ページ公開中");
    await expect(bannerLink).toContainText("2026アマ・アンサンブルコンテスト");
    await expect(bannerLink).toContainText("2027年2月23日（火・祝）");
    await expect(bannerLink).toContainText(
      "2026年12月16日（水）〜 2027年1月15日（金）",
    );

    const [bannerBox, newsBox] = await Promise.all([
      bannerLink.boundingBox(),
      page.locator("#news").boundingBox(),
    ]);
    expect(bannerBox).not.toBeNull();
    expect(newsBox).not.toBeNull();
    expect(bannerBox!.y).toBeLessThan(newsBox!.y);
    expect(bannerBox!.y).toBeLessThan(800);

    await bannerLink.click();
    await expect(page).toHaveURL(EVENT_PAGE_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "2026アマ・アンサンブルコンテスト",
    );
  });

  test("navigates to the event page via BLOWING global navigation menu on desktop and mobile", async ({
    page,
  }) => {
    await page.goto("/");

    const viewport = page.viewportSize();
    const isDesktop = (viewport?.width ?? 1280) >= 960;
    const hamburger = page.locator("#hamburger");
    const menuEnsembleLink = page
      .locator("#menu")
      .getByRole("link", { name: "アンサンブルコンテスト", exact: true });

    if (isDesktop) {
      await expect(hamburger).toBeHidden();
      await expect(menuEnsembleLink).toBeVisible();
      await expect(menuEnsembleLink).toHaveAttribute("href", EVENT_PAGE_PATH);
      await menuEnsembleLink.click();
    } else {
      await expect(hamburger).toBeVisible();
      await expect(hamburger).toHaveAttribute("aria-label", "メニューを開く");
      await expect(hamburger).toHaveAttribute("aria-expanded", "false");
      await expect(menuEnsembleLink).toBeHidden();

      await hamburger.click();
      await expect(hamburger).toHaveAttribute("aria-expanded", "true");
      await expect(hamburger).toHaveAttribute("aria-label", "メニューを閉じる");
      await expect(menuEnsembleLink).toBeVisible();
      await expect(menuEnsembleLink).toHaveAttribute("href", EVENT_PAGE_PATH);

      await menuEnsembleLink.click();
    }

    await expect(page).toHaveURL(EVENT_PAGE_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "2026アマ・アンサンブルコンテスト",
    );
  });

  test("serves /event/2026-ama-ensemble-contest without trailing slash and renders / with no errors", async ({
    page,
  }) => {
    const { pageErrors, consoleErrors } = attachRuntimeErrorCollectors(page);

    await page.goto("/event/2026-ama-ensemble-contest");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "2026アマ・アンサンブルコンテスト",
    );

    await page.goto("/");
    await expect(page.locator("a.ensemble-banner")).toBeVisible();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
