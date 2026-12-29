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
    const menuEnsembleLink = page.locator("#menu a.nav-ensemble-cta");

    const roleLinks = page
      .locator("#menu")
      .getByRole("link", { name: /アンサンブルコンテスト/ });
    await expect(
      page.locator(`#menu ul.menu-list a[href='${EVENT_PAGE_PATH}']`),
    ).toHaveCount(0);
    await expect(menuEnsembleLink).toHaveCount(1);
    await expect(menuEnsembleLink).toHaveAttribute("href", EVENT_PAGE_PATH);
    await expect(menuEnsembleLink).toContainText("特設ページ");
    await expect(menuEnsembleLink).toContainText("アンサンブルコンテスト");
    await expect(menuEnsembleLink).toContainText("2027年2月23日（火・祝）開催");

    if (isDesktop) {
      await expect(hamburger).toBeHidden();
      await expect(menuEnsembleLink).toBeVisible();
      await expect(roleLinks).toHaveCount(1);
      await menuEnsembleLink.click();
    } else {
      await expect(roleLinks).toHaveCount(0);
      await expect(hamburger).toBeVisible();
      await expect(hamburger).toHaveAttribute("aria-label", "メニューを開く");
      await expect(hamburger).toHaveAttribute("aria-expanded", "false");
      await expect(menuEnsembleLink).toBeHidden();

      await hamburger.click();
      await expect(hamburger).toHaveAttribute("aria-expanded", "true");
      await expect(hamburger).toHaveAttribute("aria-label", "メニューを閉じる");
      await expect(menuEnsembleLink).toBeVisible();
      await expect(roleLinks).toHaveCount(1);

      await page.keyboard.press("Escape");
      await expect(hamburger).toHaveAttribute("aria-expanded", "false");
      await expect(menuEnsembleLink).toBeHidden();
      await expect(hamburger).toBeFocused();

      await hamburger.click();
      await expect(menuEnsembleLink).toBeVisible();
      await menuEnsembleLink.click();
    }

    await expect(page).toHaveURL(EVENT_PAGE_URL_REGEX);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "2026アマ・アンサンブルコンテスト",
    );
  });

  for (const path of ["/about/", "/news/"]) {
    test(`shows a prominent, accessible sidebar CTA on ${path} and navigates to the event page`, async ({
      page,
    }) => {
      await page.goto(path);

      const viewport = page.viewportSize();
      const isDesktop = (viewport?.width ?? 1280) >= 960;
      const cta = page.locator("#menu a.nav-ensemble-cta");
      const menuList = page.locator("#menu ul.menu-list");

      await expect(page.locator("a.ensemble-banner")).toHaveCount(0);

      if (!isDesktop) {
        await page.locator("#hamburger").click();
      }
      await expect(cta).toBeVisible();

      // Placement: DOM order and geometry
      const precedes = await cta.evaluate((el) => {
        const list = document.querySelector("#menu ul.menu-list")!;
        return Boolean(
          el.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING,
        );
      });
      expect(precedes).toBe(true);
      const [ctaBox, listBox] = await Promise.all([
        cta.boundingBox(),
        menuList.boundingBox(),
      ]);
      expect(ctaBox).not.toBeNull();
      expect(listBox).not.toBeNull();
      expect(ctaBox!.y).toBeLessThan(listBox!.y);
      expect(ctaBox!.height).toBeGreaterThanOrEqual(44);

      // Prominence styles & horizontal margin check
      const styles = await cta.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          backgroundImage: s.backgroundImage,
          borderTopColor: s.borderTopColor,
          borderBottomColor: s.borderBottomColor,
          borderLeftColor: s.borderLeftColor,
          borderTopWidth: s.borderTopWidth,
          borderRightWidth: s.borderRightWidth,
          borderBottomWidth: s.borderBottomWidth,
          borderLeftWidth: s.borderLeftWidth,
          marginLeft: parseFloat(s.marginLeft),
          marginRight: parseFloat(s.marginRight),
        };
      });
      expect(styles.backgroundImage).toContain("linear-gradient");
      expect(styles.borderTopColor).toBe("rgb(212, 161, 62)");
      expect(styles.borderBottomColor).toBe("rgb(212, 161, 62)");

      if (isDesktop) {
        expect(styles.marginLeft).toBe(0);
        expect(styles.marginRight).toBe(0);
        expect(styles.borderTopWidth).toBe("3px");
        expect(styles.borderBottomWidth).toBe("3px");
        expect(styles.borderLeftWidth).toBe("0px");
        expect(styles.borderRightWidth).toBe("0px");
      } else {
        expect(styles.borderLeftColor).toBe("rgb(212, 161, 62)");
        expect(styles.borderTopWidth).toBe("2px");
        expect(styles.borderRightWidth).toBe("2px");
        expect(styles.borderBottomWidth).toBe("2px");
        expect(styles.borderLeftWidth).toBe("2px");
      }

      // Overflow
      const overflow = await page.evaluate(() => {
        const menu = document.querySelector("#menu")!;
        return {
          menuScroll: menu.scrollWidth,
          menuClient: menu.clientWidth,
          docScroll: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        };
      });
      expect(overflow.menuScroll).toBeLessThanOrEqual(overflow.menuClient);
      expect(overflow.docScroll).toBeLessThanOrEqual(overflow.innerWidth);

      // Keyboard focus indicator
      await page.keyboard.press("Tab");
      await cta.focus();
      await expect(cta).toBeFocused();
      const outline = await cta.evaluate((el) => {
        const s = getComputedStyle(el);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      expect(outline.style).not.toBe("none");
      expect(outline.width).toBeGreaterThan(0);

      await cta.click();
      await expect(page).toHaveURL(EVENT_PAGE_URL_REGEX);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        "2026アマ・アンサンブルコンテスト",
      );
    });
  }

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

test.describe("BLOWING Global Navigation Current State", () => {
  const topLevelCases = [
    { path: "/", expectedHref: "/" },
    { path: "/news/", expectedHref: "/news/" },
    { path: "/news/?year=2026", expectedHref: "/news/" },
    { path: "/about/", expectedHref: "/about/" },
  ];

  for (const { path, expectedHref } of topLevelCases) {
    test(`marks ${expectedHref} as current on ${path}`, async ({ page }) => {
      await page.goto(path);

      const currentLinks = page.locator('#menu ul.menu-list a[aria-current="page"]');
      await expect(currentLinks).toHaveCount(1);
      await expect(currentLinks).toHaveAttribute("href", expectedHref);
    });
  }

  test("marks /news/ as current on news descendant pages with or without trailing slash", async ({
    page,
  }) => {
    await page.goto("/news/");
    await page.locator(".post-area a.post-link").first().click();
    await expect(page).toHaveURL(/\/news\/[^/?#]+/);

    const articlePath = new URL(page.url()).pathname.replace(/\/+$/, "");
    const viewport = page.viewportSize();
    const isDesktop = (viewport?.width ?? 1280) >= 960;

    const currentLinks = page.locator('#menu ul.menu-list a[aria-current="page"]');
    await expect(currentLinks).toHaveCount(1);
    await expect(currentLinks).toHaveAttribute("href", "/news/");

    if (!isDesktop) {
      await page.locator("#hamburger").click();
    }
    const newsLink = page.locator('#menu ul.menu-list a[href="/news/"]');
    await expect(newsLink).toBeVisible();
    await expect(newsLink).toHaveAttribute("aria-current", "page");

    const styles = await newsLink.evaluate((el) => {
      const s = getComputedStyle(el);
      return {
        borderLeftWidth: s.borderLeftWidth,
        borderLeftColor: s.borderLeftColor,
      };
    });
    expect(styles.borderLeftWidth).toBe("8px");
    expect(styles.borderLeftColor).toBe("rgb(159, 22, 106)");

    for (const variant of [articlePath, `${articlePath}/`]) {
      await page.goto(variant);
      const variantCurrentLinks = page.locator('#menu ul.menu-list a[aria-current="page"]');
      await expect(variantCurrentLinks).toHaveCount(1);
      await expect(variantCurrentLinks).toHaveAttribute("href", "/news/");
    }
  });

  test("does not mark any nav link as current on 404 page", async ({ page }) => {
    await page.goto("/non-existent-page-for-nav-check/");

    const currentLinks = page.locator('#menu ul.menu-list a[aria-current="page"]');
    await expect(currentLinks).toHaveCount(0);
  });
});
