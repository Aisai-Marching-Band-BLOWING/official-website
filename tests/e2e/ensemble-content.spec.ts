import { expect, test } from "@playwright/test";

const EXPECTED_SHARED_PERCUSSION = [
  "マリンバ",
  "グロッケンシュピール",
  "シロフォン",
  "ビブラフォン",
  "ティンパニ",
  "バスドラム",
] as const;

const EXPECTED_JUDGES = [
  {
    name: "辻井 直幸 先生",
    affiliation: "奈良学園大学 教授",
  },
  {
    name: "木本 昌光 先生",
    affiliation: "愛知県立一宮南高等学校 吹奏楽部顧問",
  },
  {
    name: "木村 俊哉 先生",
    affiliation: "稲沢市部活動地域展開「いな活」外部指導者",
  },
] as const;

const EXPECTED_ENTRY_STEPS = [
  {
    badge: "STEP 01",
    title: "代表保護者が申込フォームを送信",
  },
  {
    badge: "STEP 02",
    title: "保護者同意フォームのURLを各家庭へ共有",
  },
  {
    badge: "STEP 03",
    title: "各家庭の保護者が同意フォームに回答",
  },
  {
    badge: "STEP 04",
    title: "全員の同意確認後、参加申込完了を通知",
  },
] as const;

const EXPECTED_PREPARE_ITEMS = [
  "チーム名と読み方（ふりがな）",
  "編成・人数",
  "出演者全員の氏名・生年月日・学校名・学年・担当楽器",
  "曲名・作曲者・編曲者",
  "演奏予定時間",
  "借用希望楽器等（共有打楽器を利用する場合）",
  "代表保護者の氏名・電話番号・メールアドレス",
] as const;

const EXPECTED_DOCUMENTS = [
  {
    title: "2026アマ・アンサンブルコンテスト 開催要項",
    fileId: "1DXftjPFhr7pQjufODx1OoS4qKZucneZP",
  },
  {
    title: "【別添】参加申込のご案内",
    fileId: "1-jawQLve-XRLnGZCII_DIxYxFKH0mpcN",
  },
] as const;

const FORBIDDEN_INSURANCE_DETAILS = [
  "東京海上",
  "損保ジャパン",
  "三井住友海上",
  "あいおいニッセイ",
  "スポーツ安全協会",
  "スポーツ安全保険",
  "死亡・後遺障害",
  "入院日額",
  "通院日額",
] as const;

const APPLICATION_FORM_URL = "https://forms.gle/8mpR4MTjGrceGADX6";
const VENUE_MAP_URL = "https://maps.app.goo.gl/34jm2DuPfFNDGHBz6";

test.describe("2026アマ・アンサンブルコンテスト 特設ページ コンテンツ・ポリシー検証", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/event/2026-ama-ensemble-contest/");
  });

  test("ページメタデータ・見出し・BLOWING本体CSSからの分離を確認する", async ({ page }) => {
    await expect(page).toHaveTitle(/2026アマ・アンサンブルコンテスト/);
    await expect(page).toHaveTitle(/愛西マーチングバンド BLOWING Jr\./);

    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute("content", "#162849");

    const h1 = page.getByRole("heading", { level: 1 });
    await expect(h1).toHaveCount(1);
    await expect(h1).toHaveText("2026アマ・アンサンブルコンテスト");

    // BLOWING公式サイトの七宝模様・サイドバーナビ・ハンバーガーメニューが存在しないこと
    await expect(page.locator(".shippo")).toHaveCount(0);
    await expect(page.locator("#hamburger")).toHaveCount(0);
    await expect(page.locator("#menu")).toHaveCount(0);
    await expect(page.locator("body > nav.nav")).toHaveCount(0);

    // BLOWING本体のブランドカラー (#9f166a / rgb(159, 22, 106)) が読み込まれていないこと
    const styleCheck = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const bodyStyle = getComputedStyle(document.body);
      return {
        colorBrandToken: rootStyle.getPropertyValue("--color-brand").trim(),
        brandRgbToken: rootStyle.getPropertyValue("--brand-rgb").trim(),
        ensNavyToken: rootStyle.getPropertyValue("--ens-navy-900").trim(),
        htmlColor: rootStyle.color,
        htmlBackground: rootStyle.backgroundColor,
        bodyColor: bodyStyle.color,
        bodyBackground: bodyStyle.backgroundColor,
      };
    });

    expect(styleCheck.colorBrandToken).toBe("");
    expect(styleCheck.brandRgbToken).toBe("");
    expect(styleCheck.ensNavyToken).toBe("#162849");

    const blowingBrandPattern = /159[,\s]+22[,\s]+106|#9f166a/i;
    expect(styleCheck.htmlColor).not.toMatch(blowingBrandPattern);
    expect(styleCheck.htmlBackground).not.toMatch(blowingBrandPattern);
    expect(styleCheck.bodyColor).not.toMatch(blowingBrandPattern);
    expect(styleCheck.bodyBackground).not.toMatch(blowingBrandPattern);
  });

  test("ヒーローセクションに主要開催情報と受付中ステータス・申込フォームリンクが表示される", async ({
    page,
  }) => {
    const hero = page.locator("#top");

    await expect(hero.getByText("2027年2月23日（火・祝）")).toBeVisible();
    await expect(hero.getByText("13:30〜16:30（予定）")).toBeVisible();
    await expect(hero.getByText("受付 13:00〜")).toBeVisible();
    await expect(hero.getByText("あいさい笑鵬公民館（佐織公民館）")).toBeVisible();
    await expect(hero.getByText(/藤浪駅/)).toBeVisible();
    await expect(hero.getByText("愛西マーチングバンド BLOWING Jr.")).toBeVisible();
    await expect(hero.getByText(/2026アマ・アンサンブルコンテスト実行委員会/)).toBeVisible();

    await expect(hero.getByText("参加申込 受付中", { exact: true })).toBeVisible();
    await expect(
      hero.getByText("2026年12月16日（水）〜 2027年1月15日（金）", { exact: true }),
    ).toBeVisible();

    const heroApplyLink = hero.getByRole("link", { name: "参加申込フォームへ", exact: true });
    await expect(heroApplyLink).toBeVisible();
    await expect(heroApplyLink).toHaveAttribute("href", APPLICATION_FORM_URL);
    await expect(heroApplyLink).toHaveAttribute("target", "_blank");
    const heroRel = (await heroApplyLink.getAttribute("rel")) ?? "";
    expect(heroRel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
  });

  test("開催概要に自主参加方針・佐織公民館マップリンクが明記され、顧問個人姓と和暦（令和）が表示されない", async ({
    page,
  }) => {
    const overview = page.locator("#overview");
    await expect(overview.getByRole("heading", { level: 2, name: "開催概要" })).toBeVisible();

    const mapLink = overview.getByRole("link", {
      name: "Googleマップで会場を見る",
      exact: true,
    });
    await expect(mapLink).toBeVisible();
    await expect(mapLink).toHaveAttribute("href", VENUE_MAP_URL);

    const policyAside = overview.getByRole("complementary");
    await expect(policyAside).toBeVisible();
    await expect(
      policyAside.getByRole("heading", { level: 3, name: /自主参加のお願い/ }),
    ).toBeVisible();
    await expect(policyAside).toContainText("自主参加");
    await expect(
      policyAside.getByText("申込みの取りまとめ・集金・引率等は求めません"),
    ).toBeVisible();

    // プライバシーポリシー準拠: 顧問個人の姓が表示されないこと、和暦（令和）を使わないこと、（外部サイト）表記を付けないこと
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain("杉浦");
    expect(bodyText).not.toContain("令和");
    expect(bodyText).not.toContain("（外部サイト）");
    await expect(page.getByText("杉浦")).toHaveCount(0);
  });

  test("演奏規定・参加費・共有打楽器6種と借用料が表示される", async ({ page }) => {
    const guidelines = page.locator("#guidelines");
    await expect(
      guidelines.getByRole("heading", { level: 2, name: "演奏規定・参加費・共有打楽器" }),
    ).toBeVisible();

    // 編成と演奏規定
    await expect(guidelines.getByText("1グループは原則2名以上10名以内とします。")).toBeVisible();
    await expect(guidelines.getByText("自由曲1曲とし、演奏時間は5分以内とします。")).toBeVisible();
    await expect(
      guidelines.getByText("原則として、同一パートを複数の奏者で重ねて演奏することは認めません。"),
    ).toBeVisible();
    await expect(
      guidelines.getByText("演奏者とは別に独立した指揮者を置くことは認めません。"),
    ).toBeVisible();

    // 参加費
    await expect(
      guidelines.getByText("1人 1,000円（傷害保険料を含む）", { exact: true }),
    ).toBeVisible();
    await expect(guidelines.getByText("当日の受付にてお支払いください。")).toBeVisible();
    await expect(
      guidelines.getByText("欠席者が出た場合も、申請した人数分をお支払いいただきます。"),
    ).toBeVisible();

    // 共有打楽器
    await expect(guidelines.getByText(/利用する1団体につき 1,000円/)).toBeVisible();

    const instrumentList = guidelines.getByRole("list", { name: "借用可能な共有打楽器一覧" });
    await expect(instrumentList).toBeVisible();
    await expect(instrumentList.getByRole("listitem")).toHaveCount(
      EXPECTED_SHARED_PERCUSSION.length,
    );

    for (const instrument of EXPECTED_SHARED_PERCUSSION) {
      await expect(instrumentList.getByText(instrument, { exact: true })).toBeVisible();
    }
  });

  test("審査方法・表彰区分・予定審査員3名と所属が表示される", async ({ page }) => {
    const judgesSection = page.locator("#judges");
    await expect(
      judgesSection.getByRole("heading", { level: 2, name: "審査と表彰・審査員" }),
    ).toBeVisible();

    await expect(
      judgesSection.getByText(/各2点から10点までの9段階で採点します/),
    ).toBeVisible();

    const awardItem = judgesSection
      .getByRole("listitem")
      .filter({ hasText: "区分で評価・表彰します" });
    await expect(awardItem).toBeVisible();
    await expect(awardItem).toContainText("優秀");
    await expect(awardItem).toContainText("優良");
    await expect(awardItem).toContainText("佳良");
    await expect(awardItem).toContainText("賞状は実行委員会名で授与します");

    await expect(
      judgesSection.getByText(/当日の表彰式は行いません。審査結果は、当日18時までに本ホームページへ掲載します/),
    ).toBeVisible();
    await expect(
      judgesSection.getByText(
        /賞状および講評用紙はPDF形式で、代表保護者の登録メールアドレスへ送付します。代表保護者はチームの各家庭へ共有してください/,
      ),
    ).toBeVisible();

    await expect(
      judgesSection.getByText("上位大会への選考を目的とするものではありません。"),
    ).toBeVisible();

    const judgeCards = judgesSection.locator(".judge-card");
    await expect(judgeCards).toHaveCount(EXPECTED_JUDGES.length);

    for (const judge of EXPECTED_JUDGES) {
      const card = judgesSection.getByRole("listitem").filter({ hasText: judge.name });
      await expect(card).toHaveCount(1);
      await expect(card).toBeVisible();
      await expect(card.getByText(judge.name, { exact: true })).toBeVisible();
      await expect(card.getByText(judge.affiliation, { exact: true })).toBeVisible();
    }
  });

  test("参加申込フロー4ステップ・事前準備7項目・参加申込フォームリンクが表示される", async ({
    page,
  }) => {
    const entrySection = page.locator("#entry");
    await expect(
      entrySection.getByRole("heading", { level: 2, name: "参加申込の流れ" }),
    ).toBeVisible();

    const applyLink = entrySection.getByRole("link", { name: "参加申込フォームを開く", exact: true });
    await expect(applyLink).toBeVisible();
    await expect(applyLink).toHaveAttribute("href", APPLICATION_FORM_URL);
    await expect(applyLink).toHaveAttribute("target", "_blank");
    const applyRel = (await applyLink.getAttribute("rel")) ?? "";
    expect(applyRel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));

    // 4ステップの表示確認
    const stepCards = entrySection.locator("ol.steps-list > li");
    await expect(stepCards).toHaveCount(EXPECTED_ENTRY_STEPS.length);

    for (const step of EXPECTED_ENTRY_STEPS) {
      await expect(entrySection.getByText(step.badge, { exact: true })).toBeVisible();
      await expect(
        entrySection.getByRole("heading", { level: 3, name: step.title, exact: true }),
      ).toBeVisible();
    }

    // 重要な注意事項
    await expect(
      entrySection.getByText(/代表保護者も、ご自身のお子さま分について同意フォームへの回答が必要です/),
    ).toBeVisible();
    await expect(
      entrySection.getByText(/チーム申込フォームの送信だけでは申込完了となりませんのでご注意ください/),
    ).toBeVisible();

    // 事前準備7項目（生年月日を含む）
    const prepareCard = entrySection
      .locator(".ens-card")
      .filter({ has: page.getByRole("heading", { level: 3, name: "申込前にご準備いただく情報" }) });
    await expect(prepareCard).toBeVisible();
    await expect(prepareCard.getByRole("listitem")).toHaveCount(EXPECTED_PREPARE_ITEMS.length);

    for (const item of EXPECTED_PREPARE_ITEMS) {
      await expect(prepareCard.getByText(item, { exact: true })).toBeVisible();
    }
    await expect(prepareCard.getByText(/生年月日/)).toBeVisible();
  });

  test("開催要項・参加申込のご案内PDFセクションが展開表示されGoogleドライブのPDFビューワーと外部リンクを表示する", async ({
    page,
  }) => {
    const documentsSection = page.locator("#documents");
    await expect(
      documentsSection.getByRole("heading", { level: 2, name: /開催要項・参加申込のご案内/ }),
    ).toBeVisible();

    // 折りたたみ (<details>) に隠されず直接展開表示されていること
    await expect(documentsSection.locator("details")).toHaveCount(0);

    const docArticles = documentsSection.getByRole("article");
    await expect(docArticles).toHaveCount(EXPECTED_DOCUMENTS.length);

    for (const doc of EXPECTED_DOCUMENTS) {
      const article = docArticles.filter({
        has: page.getByRole("heading", { level: 3, name: doc.title, exact: true }),
      });
      await expect(article).toBeVisible();
      await expect(
        article.getByRole("heading", { level: 3, name: doc.title, exact: true }),
      ).toBeVisible();

      // プレースホルダーは非表示
      await expect(article.getByText("公開用PDFを準備中です")).toHaveCount(0);

      // 埋め込みiframe
      const iframe = article.locator("iframe");
      await expect(iframe).toHaveCount(1);
      await expect(iframe).toHaveAttribute(
        "src",
        `https://drive.google.com/file/d/${doc.fileId}/preview`,
      );
      await expect(iframe).toHaveAttribute("title", new RegExp(doc.title));
      await expect(iframe).toHaveAttribute("loading", "lazy");

      // 新しいタブで開くリンク
      const openLink = article.getByRole("link", { name: /新しいタブで開く/ });
      await expect(openLink).toBeVisible();
      await expect(openLink).toHaveAttribute(
        "href",
        `https://drive.google.com/file/d/${doc.fileId}/view`,
      );
      await expect(openLink).toHaveAttribute("target", "_blank");
      const rel = (await openLink.getAttribute("rel")) ?? "";
      expect(rel.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
    }
  });

  test("傷害保険・個人情報の取扱い・安全管理ポリシーとプライバシーポリシーリンクを確認する", async ({
    page,
  }) => {
    const privacySection = page.locator("#privacy");
    await expect(
      privacySection.getByRole("heading", {
        level: 2,
        name: "傷害保険・個人情報の取扱い・安全管理",
      }),
    ).toBeVisible();

    await expect(
      privacySection.getByText(/参加費（1人1,000円）には傷害保険料が含まれます/),
    ).toBeVisible();
    await expect(privacySection.getByText("氏名および生年月日", { exact: true })).toBeVisible();
    await expect(
      privacySection.getByText(/出演者名簿や保護者の連絡先は公開しません/),
    ).toBeVisible();

    const privacyLink = privacySection.getByRole("link", { name: "プライバシーポリシー" });
    await expect(privacyLink).toBeVisible();
    await expect(privacyLink).toHaveAttribute("href", "/privacy/");

    // 特定の保険会社名や補償金額表を記載しないポリシーの確認
    await expect(privacySection.locator("table")).toHaveCount(0);
    const privacyText = await privacySection.innerText();
    for (const forbidden of FORBIDDEN_INSURANCE_DETAILS) {
      expect(privacyText).not.toContain(forbidden);
    }
  });

  test("お問い合わせ窓口はGoogleフォームが主導線となり、メールは送信不可時の代替窓口として案内される", async ({
    page,
  }) => {
    const contactSection = page.locator("#contact");
    await expect(
      contactSection.getByRole("heading", { level: 2, name: "お問い合わせ・変更連絡窓口" }),
    ).toBeVisible();

    const primaryCard = contactSection.locator(".contact-primary");
    await expect(
      primaryCard.getByRole("heading", { level: 3, name: "お問い合わせフォーム（Googleフォーム）" }),
    ).toBeVisible();
    const formLink = primaryCard.getByRole("link", { name: "お問い合わせフォームを開く", exact: true });
    await expect(formLink).toBeVisible();
    await expect(formLink).toHaveAttribute("href", "https://forms.gle/5KWd8cXxM4kSm56p9");
    await expect(formLink).toHaveAttribute("target", "_blank");

    const rel = await formLink.getAttribute("rel");
    expect(rel?.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));

    const fallbackCard = contactSection.locator(".contact-fallback");
    await expect(
      fallbackCard.getByRole("heading", { level: 3, name: /フォームからどうしても送信できない場合/ }),
    ).toBeVisible();
    await expect(
      fallbackCard.getByText("aisai.marchingband+ama.ensemble[at]gmail.com", { exact: true }),
    ).toBeVisible();

    const [primaryBox, fallbackBox] = await Promise.all([
      primaryCard.boundingBox(),
      fallbackCard.boundingBox(),
    ]);
    expect(primaryBox).not.toBeNull();
    expect(fallbackBox).not.toBeNull();
    expect(primaryBox!.y).toBeLessThan(fallbackBox!.y);
  });
});
