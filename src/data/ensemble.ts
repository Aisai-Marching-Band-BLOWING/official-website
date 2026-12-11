export interface EnsembleNavItem {
  href: string;
  label: string;
}

export interface EnsembleJudge {
  name: string;
  affiliation: string;
}

export interface EnsembleStep {
  number: string;
  title: string;
  description: string;
  note?: string;
}

export interface EnsembleDocument {
  id: string;
  title: string;
  subtitle: string;
  /**
   * Google Drive の公開用PDFのファイルIDを設定してください。
   * 例: https://drive.google.com/file/d/<ここがFILE_ID>/view
   * 先頭が "TODO_" の間は準備中プレースホルダーを表示し、IDを差し替えると自動でPDFビューワーが表示されます。
   */
  fileId: string;
}

export const ENSEMBLE_EVENT = {
  path: "/event/2026-ama-ensemble-contest/",
  title: "2026アマ・アンサンブルコンテスト",
  subtitle: "AMA ENSEMBLE CONTEST 2026",
  metaDescription:
    "2027年2月23日（火・祝）開催「2026アマ・アンサンブルコンテスト」（主催：愛西マーチングバンド BLOWING Jr.）の特設ページです。開催要項、演奏規定、共有打楽器、参加申込方法をご案内しています。",
  date: "2027年2月23日（火・祝）",
  time: "13:30〜16:30（予定）",
  receptionTime: "受付 13:00〜",
  venueName: "あいさい笑鵬会館（旧佐織公民館）",
  venueAccess: "名鉄津島線「藤浪駅」より徒歩約10分",
  venueMapUrl: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent("佐織公民館 愛知県愛西市")}`,
  organizer: "愛西マーチングバンド BLOWING Jr.",
  committee: "2026アマ・アンサンブルコンテスト実行委員会",
  applicationPeriod: "2026年12月16日（水）〜 2027年1月15日（金）",
  applicationFormUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLScc5DZfvX0UcvMtmfYLrFmaySOnVI44SDkkb5RHm6UPjmRgUw/viewform",
  feePerPerson: "1人 1,000円（傷害保険料を含む）",
  percussionFee: "利用する1団体につき 1,000円",
  contactEmailDisplay: "aisai.marchingband+ensemble[at]gmail.com",
  contactFormUrl: "https://forms.gle/5KWd8cXxM4kSm56p9",
} as const;

export const ENSEMBLE_NAV_ITEMS: readonly EnsembleNavItem[] = [
  { href: "#overview", label: "開催概要" },
  { href: "#guidelines", label: "規定・参加費" },
  { href: "#judges", label: "審査・表彰" },
  { href: "#entry", label: "申込方法" },
  { href: "#documents", label: "要項PDF" },
  { href: "#contact", label: "お問い合わせ" },
];

export const ENSEMBLE_SHARED_PERCUSSION: readonly string[] = [
  "マリンバ",
  "グロッケンシュピール",
  "シロフォン",
  "ビブラフォン",
  "ティンパニ",
  "バスドラム",
];

export const ENSEMBLE_RULES: readonly string[] = [
  "1グループは原則2名以上10名以内とします。",
  "使用楽器は、原則として木管楽器、金管楽器、打楽器およびコントラバスとします。",
  "自由曲1曲とし、演奏時間は5分以内とします。",
  "原則として、同一パートを複数の奏者で重ねて演奏することは認めません。",
  "演奏者とは別に独立した指揮者を置くことは認めません。",
  "著作権のある楽曲を編曲して演奏する場合は、必要な許諾を参加者側で得てください。",
  "出演順は、編成・使用楽器・打楽器の転換等を考慮し、主催者が決定します。",
];

export const ENSEMBLE_JUDGES: readonly EnsembleJudge[] = [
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
];

export const ENSEMBLE_ENTRY_STEPS: readonly EnsembleStep[] = [
  {
    number: "01",
    title: "代表保護者が申込フォームを送信",
    description:
      "チームの代表保護者1名が、本ページ掲載の「参加申込フォーム」に必要事項を入力して送信します。",
  },
  {
    number: "02",
    title: "保護者同意フォームのURLを各家庭へ共有",
    description:
      "登録された代表保護者のメールアドレス宛に、保護者同意フォームのURLと回答方法が届きます。出演メンバーの各家庭へ共有してください。",
  },
  {
    number: "03",
    title: "各家庭の保護者が同意フォームに回答",
    description:
      "出演者それぞれの保護者が、案内された期限までに同意フォームへ回答します。",
    note: "代表保護者も、ご自身のお子さま分について同意フォームへの回答が必要です。",
  },
  {
    number: "04",
    title: "全員の同意確認後、参加申込完了を通知",
    description:
      "主催者がチーム全員分の保護者同意を確認した後、代表保護者へ「参加申込完了」のメールをお送りします。",
    note: "チーム申込フォームの送信だけでは申込完了となりませんのでご注意ください。",
  },
];

export const ENSEMBLE_PREPARE_ITEMS: readonly string[] = [
  "チーム名と読み方（ふりがな）",
  "編成・人数",
  "出演者全員の氏名・生年月日・学校名・学年・担当楽器",
  "曲名・作曲者・編曲者",
  "演奏予定時間",
  "借用希望楽器等（共有打楽器を利用する場合）",
  "代表保護者の氏名・電話番号・メールアドレス",
];

export const ENSEMBLE_DOCUMENTS: readonly EnsembleDocument[] = [
  {
    id: "doc-guidelines",
    title: "2026アマ・アンサンブルコンテスト 開催要項",
    subtitle: "大会趣旨・参加資格・演奏規定・審査・参加費等の全文",
    fileId: "1DXftjPFhr7pQjufODx1OoS4qKZucneZP",
  },
  {
    id: "doc-application-guide",
    title: "【別添】参加申込のご案内",
    subtitle: "申込手順・事前準備項目・当日の支払い・連絡窓口のご案内",
    fileId: "1-jawQLve-XRLnGZCII_DIxYxFKH0mpcN",
  },
];
