import { expect, test, type Page } from "@playwright/test";

const HEADER_NAV_ITEMS = [
  { href: "#overview", label: "開催概要" },
  { href: "#guidelines", label: "規定・参加費" },
  { href: "#judges", label: "審査・表彰" },
  { href: "#entry", label: "申込方法" },
  { href: "#documents", label: "要項PDF" },
  { href: "#contact", label: "お問い合わせ" },
] as const;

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

async function assertNoHorizontalOverflow(page: Page) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(
    metrics.scrollWidth,
    `Expected scrollWidth (${metrics.scrollWidth}) <= innerWidth (${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth);
}

async function waitForSectionVisibleBelowHeader(page: Page, sectionId: string) {
  const header = page.locator("header");
  const section = page.locator(sectionId);
  const heading = section.getByRole("heading", { level: 2 });

  await expect(section).toBeVisible();
  await expect(heading).toBeVisible();

  await expect
    .poll(
      async () => {
        const [headerBox, sectionBox, headingBox, viewportHeight] =
          await Promise.all([
            header.boundingBox(),
            section.boundingBox(),
            heading.boundingBox(),
            page.evaluate(() => window.innerHeight),
          ]);

        if (!headerBox || !sectionBox || !headingBox) {
          return { ok: false, reason: "missing bounding box" };
        }

        const headerBottom = headerBox.y + headerBox.height;
        const sectionTopOk =
          sectionBox.y >= 0 && sectionBox.y < viewportHeight;
        const headingVisibleBelowHeader =
          headingBox.y >= headerBottom - 2 &&
          headingBox.y + headingBox.height <= viewportHeight;

        return {
          ok: sectionTopOk && headingVisibleBelowHeader,
          headerBottom,
          sectionTop: sectionBox.y,
          headingTop: headingBox.y,
          headingBottom: headingBox.y + headingBox.height,
          viewportHeight,
        };
      },
      {
        timeout: 5000,
        message: `Expected section ${sectionId} and its heading to settle in viewport without being obscured by sticky header`,
      },
    )
    .toMatchObject({ ok: true });
}

const EVENT_PAGE_PATH = "/event/2026-ama-ensemble-contest/";

test.describe("2026アマ・アンサンブルコンテスト UX & Accessibility", () => {
  test("has no horizontal overflow at initial load and after scrolling", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);
    await assertNoHorizontalOverflow(page);

    await page.evaluate(() => {
      window.scrollTo({
        top: Math.floor(document.documentElement.scrollHeight / 2),
        behavior: "instant",
      });
    });
    await assertNoHorizontalOverflow(page);

    await page.locator("footer").scrollIntoViewIfNeeded();
    await assertNoHorizontalOverflow(page);
  });

  test("exposes proper semantic landmarks and sequential heading hierarchy", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const main = page.locator("main");
    await expect(main).toHaveCount(1);
    await expect(main).toHaveAttribute("id", "main-content");

    await expect(page.locator("header")).toHaveCount(1);
    await expect(page.locator("footer")).toHaveCount(1);
    await expect(page.locator("nav")).toHaveCount(2);

    const headerNav = page.getByRole("navigation", {
      name: "ページ内メニュー",
    });
    const footerNav = page.getByRole("navigation", { name: "関連リンク" });
    await expect(headerNav).toHaveCount(1);
    await expect(footerNav).toHaveCount(1);
    await expect(footerNav).toBeVisible();

    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 896;
    if (isDesktop) {
      await expect(headerNav).toBeVisible();
    } else {
      await expect(page.locator("[data-ens-menu-button]")).toBeVisible();
    }

    const h1 = page.locator("h1");
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("2026アマ・アンサンブルコンテスト");

    const headingLevels = await page.evaluate(() =>
      Array.from(document.querySelectorAll("h1, h2, h3, h4, h5, h6")).map(
        (el) => Number(el.tagName.slice(1)),
      ),
    );

    expect(headingLevels.length).toBeGreaterThan(1);
    expect(headingLevels[0]).toBe(1);
    expect(headingLevels.filter((level) => level === 1)).toHaveLength(1);

    for (let i = 1; i < headingLevels.length; i += 1) {
      const prev = headingLevels[i - 1];
      const curr = headingLevels[i];
      expect(
        curr,
        `Skipped heading level at index ${i}: h${prev} -> h${curr}`,
      ).toBeLessThanOrEqual(prev + 1);
    }
  });

  test("skip link becomes visible on keyboard focus and moves focus to #main-content", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const skipLink = page.getByRole("link", { name: "本文へスキップ" });
    await expect(skipLink).toHaveCount(1);
    await expect(skipLink).toHaveAttribute("href", "#main-content");

    const hiddenBox = await skipLink.boundingBox();
    expect(hiddenBox).not.toBeNull();
    expect(hiddenBox!.width).toBeLessThanOrEqual(1);
    expect(hiddenBox!.height).toBeLessThanOrEqual(1);

    await page.keyboard.press("Tab");
    await expect(skipLink).toBeFocused();

    const visibleBox = await skipLink.boundingBox();
    expect(visibleBox).not.toBeNull();
    expect(visibleBox!.width).toBeGreaterThan(50);
    expect(visibleBox!.height).toBeGreaterThan(20);

    const clipPath = await skipLink.evaluate(
      (el) => getComputedStyle(el).clipPath,
    );
    expect(clipPath).not.toContain("inset(50%)");

    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("sticky header (desktop inline & mobile hamburger) and in-page anchor links work cleanly", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const header = page.locator("header");
    const menuButton = page.locator("[data-ens-menu-button]");
    const menuPanel = page.locator("#ensemble-nav-menu");
    const headerNav = page.getByRole("navigation", {
      name: "ページ内メニュー",
    });
    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 896;

    if (isDesktop) {
      await expect(menuButton).toBeHidden();
      await expect(menuPanel).toBeVisible();
    } else {
      await expect(menuButton).toBeVisible();
      await expect(menuButton).toHaveAttribute("aria-expanded", "false");
      await expect(menuPanel).toBeHidden();

      // Escape closes an opened mobile menu and restores focus to button
      await menuButton.click();
      await expect(menuButton).toHaveAttribute("aria-expanded", "true");
      await expect(menuPanel).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(menuButton).toHaveAttribute("aria-expanded", "false");
      await expect(menuPanel).toBeHidden();
      await expect(menuButton).toBeFocused();
    }

    for (const item of HEADER_NAV_ITEMS) {
      if (!isDesktop) {
        await menuButton.click();
        await expect(menuButton).toHaveAttribute("aria-expanded", "true");
        await expect(menuPanel).toBeVisible();
      }

      const navLink = headerNav.getByRole("link", {
        name: item.label,
        exact: true,
      });
      await expect(navLink).toHaveAttribute("href", item.href);
      await navLink.click();

      if (!isDesktop) {
        await expect(menuButton).toHaveAttribute("aria-expanded", "false");
        await expect(menuPanel).toBeHidden();
      }

      await expect(page).toHaveURL(new RegExp(`${item.href}$`));
      await waitForSectionVisibleBelowHeader(page, item.href);

      const headerBox = await header.boundingBox();
      expect(headerBox).not.toBeNull();
      expect(headerBox!.y).toBeGreaterThanOrEqual(0);
      expect(headerBox!.y).toBeLessThanOrEqual(1);
    }
  });

  test("hero CTA links include application form and #entry anchor jump", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const applyCta = page.getByRole("link", {
      name: /参加申込フォームへ/,
    });
    await expect(applyCta).toHaveAttribute(
      "href",
      "https://forms.gle/8mpR4MTjGrceGADX6",
    );
    await expect(applyCta).toHaveAttribute("target", "_blank");

    const entryCta = page.getByRole("link", {
      name: "申込方法・事前準備を見る",
    });
    await expect(entryCta).toHaveAttribute("href", "#entry");
    await entryCta.click();
    await expect(page).toHaveURL(/#entry$/);
    await waitForSectionVisibleBelowHeader(page, "#entry");
  });

  test("header nav links and primary/hero buttons meet touch target minimum heights", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const isDesktop = (page.viewportSize()?.width ?? 1280) >= 896;
    const isCoarsePointer = await page.evaluate(
      () => window.matchMedia("(pointer: coarse)").matches,
    );
    const minNavHeight = isDesktop ? (isCoarsePointer ? 44 : 40) : 44;

    if (!isDesktop) {
      const menuButton = page.locator("[data-ens-menu-button]");
      const btnBox = await menuButton.boundingBox();
      expect(btnBox).not.toBeNull();
      expect(btnBox!.width).toBeGreaterThanOrEqual(44);
      expect(btnBox!.height).toBeGreaterThanOrEqual(44);
      await menuButton.click();
    }

    const headerNavLinks = page
      .getByRole("navigation", { name: "ページ内メニュー" })
      .getByRole("link");
    const navCount = await headerNavLinks.count();
    expect(navCount).toBe(HEADER_NAV_ITEMS.length);

    for (let i = 0; i < navCount; i += 1) {
      const link = headerNavLinks.nth(i);
      const box = await link.boundingBox();
      expect(box).not.toBeNull();
      expect(
        box!.height,
        `Header nav link #${i} height (${box!.height}px) should be >= ${minNavHeight}px`,
      ).toBeGreaterThanOrEqual(minNavHeight);
    }

    if (!isDesktop) {
      await page.locator("[data-ens-menu-button]").click();
    }

    const heroApplyCta = page.getByRole("link", {
      name: "参加申込フォームへ",
      exact: true,
    });
    const heroEntryCta = page.getByRole("link", {
      name: "申込方法・事前準備を見る",
    });
    const entryApplyButton = page.getByRole("link", {
      name: "参加申込フォームを開く",
      exact: true,
    });
    const contactFormButton = page.getByRole("link", {
      name: "お問い合わせフォームを開く",
      exact: true,
    });

    for (const control of [
      heroApplyCta,
      heroEntryCta,
      entryApplyButton,
      contactFormButton,
    ]) {
      const box = await control.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(48);
    }
  });

  test("external links enforce target=_blank and rel=noopener noreferrer", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const mapLink = page.getByRole("link", {
      name: "Googleマップで会場を見る",
      exact: true,
    });
    await expect(mapLink).toHaveAttribute(
      "href",
      "https://maps.app.goo.gl/34jm2DuPfFNDGHBz6",
    );
    await expect(mapLink).toHaveAttribute("target", "_blank");
    const mapRel = (await mapLink.getAttribute("rel")) ?? "";
    expect(mapRel.split(/\s+/)).toEqual(
      expect.arrayContaining(["noopener", "noreferrer"]),
    );

    const contactFormLink = page.getByRole("link", {
      name: "お問い合わせフォームを開く",
      exact: true,
    });
    await expect(contactFormLink).toHaveAttribute(
      "href",
      "https://forms.gle/5KWd8cXxM4kSm56p9",
    );
    await expect(contactFormLink).toHaveAttribute("target", "_blank");
    const contactRel = (await contactFormLink.getAttribute("rel")) ?? "";
    expect(contactRel.split(/\s+/)).toEqual(
      expect.arrayContaining(["noopener", "noreferrer"]),
    );

    const allBlankLinks = page.locator('a[target="_blank"]');
    const blankCount = await allBlankLinks.count();
    expect(blankCount).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < blankCount; i += 1) {
      const rel = (await allBlankLinks.nth(i).getAttribute("rel")) ?? "";
      expect(rel.split(/\s+/)).toEqual(
        expect.arrayContaining(["noopener", "noreferrer"]),
      );
    }
  });

  test("footer links navigate to BLOWING top page and privacy policy", async ({
    page,
  }) => {
    await page.goto(EVENT_PAGE_PATH);

    const footerNav = page.getByRole("navigation", { name: "関連リンク" });
    await footerNav
      .getByRole("link", { name: "BLOWING 公式サイトへ戻る" })
      .click();
    await expect(page).toHaveURL(/\/$/);
    expect(new URL(page.url()).pathname).toBe("/");
    await expect(page).toHaveTitle(/Aisai Marching Band BLOWING/);

    await page.goto(EVENT_PAGE_PATH);
    await page
      .getByRole("navigation", { name: "関連リンク" })
      .getByRole("link", { name: "プライバシーポリシー" })
      .click();
    await expect(page).toHaveURL(/\/privacy\/$/);
    expect(new URL(page.url()).pathname).toBe("/privacy/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });

  test("renders event page with no console errors or uncaught page errors", async ({
    page,
  }) => {
    const { pageErrors, consoleErrors } = attachRuntimeErrorCollectors(page);

    await page.goto(EVENT_PAGE_PATH);
    await page.locator("footer").scrollIntoViewIfNeeded();

    expect(pageErrors).toEqual([]);
    expect(consoleErrors).toEqual([]);
  });
});
