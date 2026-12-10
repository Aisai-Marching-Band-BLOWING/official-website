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
  "2026アマ・アンサンブルコンテスト 開催要項",
  "【別添】参加申込のご案内",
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

test.describe("2026アマ・アンサンブルコンテスト 特設ページ コンテンツ・ポリシー検証", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/ensemble/");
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

  test("ヒーローセクションに主要開催情報とPhase 1受付ステータスが表示される", async ({ page }) => {
    const hero = page.locator("#top");

    await expect(hero.getByText("2027年2月23日（火・祝）")).toBeVisible();
    await expect(hero.getByText("13:30〜16:30（予定）")).toBeVisible();
    await expect(hero.getByText("受付 13:00〜")).toBeVisible();
    await expect(hero.getByText("あいさい笑鵬会館（旧佐織公民館）")).toBeVisible();
    await expect(hero.getByText(/藤浪駅/)).toBeVisible();
    await expect(hero.getByText("愛西マーチングバンド BLOWING Jr.")).toBeVisible();
    await expect(hero.getByText(/2026アマ・アンサンブルコンテスト実行委員会/)).toBeVisible();

    await expect(hero.getByText("参加申込 受付開始前", { exact: true })).toBeVisible();
    await expect(
      hero.getByText("2026年12月16日（水）〜 2027年1月15日（金）", { exact: true }),
    ).toBeVisible();
  });

  test("開催概要に自主参加方針と学校・顧問への非依頼事項が明記され、顧問個人姓が表示されない", async ({
    page,
  }) => {
    const overview = page.locator("#overview");
    await expect(overview.getByRole("heading", { level: 2, name: "開催概要" })).toBeVisible();

    const policyAside = overview.getByRole("complementary");
    await expect(policyAside).toBeVisible();
    await expect(
      policyAside.getByRole("heading", { level: 3, name: /自主参加のお願い/ }),
    ).toBeVisible();
    await expect(policyAside).toContainText("自主参加");
    await expect(
      policyAside.getByText("申込みの取りまとめ・集金・引率等は求めません"),
    ).toBeVisible();

    // プライバシーポリシー準拠: 顧問個人の姓がページ本文のどこにも表示されないこと
    const bodyText = await page.evaluate(() => document.body.innerText);
    expect(bodyText).not.toContain("杉浦");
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

    const awardItem = judgesSection.getByRole("listitem").filter({ hasText: "講評用紙を配付" });
    await expect(awardItem).toBeVisible();
    await expect(awardItem).toContainText("優秀");
    await expect(awardItem).toContainText("優良");
    await expect(awardItem).toContainText("佳良");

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

  test("参加申込フロー4ステップ・事前準備7項目・Phase 1無効化CTAが表示される", async ({
    page,
  }) => {
    const entrySection = page.locator("#entry");
    await expect(
      entrySection.getByRole("heading", { level: 2, name: "参加申込の流れ" }),
    ).toBeVisible();

    // Phase 1 申込ボタンは無効化されており、12月16日公開予定を示すこと
    const applyButton = entrySection.getByRole("button", { name: /12月16日/ });
    await expect(applyButton).toBeVisible();
    await expect(applyButton).toBeDisabled();
    await expect(applyButton).toHaveText(/申込フォームは12月16日（水）公開予定/);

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

  test("開催要項・参加申込のご案内PDFセクションが展開表示され準備中ステータスを示す", async ({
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

    for (const docTitle of EXPECTED_DOCUMENTS) {
      const article = docArticles.filter({
        has: page.getByRole("heading", { level: 3, name: docTitle, exact: true }),
      });
      await expect(article).toBeVisible();
      await expect(
        article.getByRole("heading", { level: 3, name: docTitle, exact: true }),
      ).toBeVisible();

      const status = article.getByRole("status");
      await expect(status).toBeVisible();
      await expect(status).toContainText("公開用PDFを準備中です");
    }

    // TODO_ プレースホルダー運用中は埋め込みiframeを表示しないこと
    await expect(documentsSection.locator("iframe")).toHaveCount(0);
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

  test("お問い合わせ窓口に専用GmailエイリアスとBLOWING問い合わせフォームリンクが表示される", async ({
    page,
  }) => {
    const contactSection = page.locator("#contact");
    await expect(
      contactSection.getByRole("heading", { level: 2, name: "お問い合わせ・変更連絡窓口" }),
    ).toBeVisible();

    await expect(
      contactSection.getByText("aisai.marchingband+ensemble[at]gmail.com", { exact: true }),
    ).toBeVisible();

    const formLink = contactSection.getByRole("link", { name: /お問い合わせフォームを開く/ });
    await expect(formLink).toBeVisible();
    await expect(formLink).toHaveAttribute("href", "https://forms.gle/5KWd8cXxM4kSm56p9");
    await expect(formLink).toHaveAttribute("target", "_blank");

    const rel = await formLink.getAttribute("rel");
    expect(rel?.split(/\s+/)).toEqual(expect.arrayContaining(["noopener", "noreferrer"]));
  });
});
