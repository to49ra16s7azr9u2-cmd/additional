import {
  type CountryCode,
  type Locale,
  type PurposeType,
  type RelationshipType,
  type TransportMethod,
} from "@/types";

/**
 * UI文言の多言語辞書。
 * 本番で規模が大きくなる場合は next-intl 等に載せ替えるが、キー体系はそのまま使える。
 */
export type MessageKey = keyof typeof MESSAGES.ja;

const MESSAGES = {
  ja: {
    "app.tagline": "失敗しない手土産を、世界中から",
    "app.title": "SouvenirMarket",
    "header.locked": "閲覧制限中",
    "header.unlocked": "見放題 残り{days}日",
    "header.write": "口コミを書く",
    "search.results": "検索結果 {count}件",
    "search.changeConditions": "条件を変更",
    "search.otherCountries": "同じ条件の他の国の例を見る",
    "search.empty": "条件に合うお土産が見つかりませんでした。予算や持ち運び方法を変えてお試しください。",
    "gate.notice": "口コミは書き出しまで読めます。1件投稿すると、30日間すべて全文で読めるようになります。",
    "gate.cta": "1ヶ月見放題にする",
    "gate.blurbLine1": "続きと失敗談は", "gate.blurbLine1Short": "この続きは",
    "gate.blurbLine2": "口コミを1件書くと1ヶ月見放題",
    "gate.readCta": "続きを読む",
    "unlock.title": "1ヶ月見放題にする",
    "unlock.stats": "いま読める口コミ {reviews}件 / 掲載商品 {souvenirs}件",
    "unlock.statsForCondition": "うちこの条件に一致 {reviews}件",
    "unlock.freeTitle": "口コミを1件書く",
    "unlock.freeNote": "投稿した日から30日間",
    "unlock.later": "あとで",
    "review.translate": "翻訳",
    "review.showOriginal": "原文を表示",
    "review.translating": "翻訳中…",
    "review.machineTranslated": "機械翻訳",
    "review.reaction": "渡した時のリアクション",
    "review.failure": "失敗談",
    "ranking.title": "カテゴリ別ランキング",
    "seo.reviewCount": "口コミ{count}件",
  },
  en: {
    "app.tagline": "Gifts that never miss, from anywhere",
    "app.title": "SouvenirMarket",
    "header.locked": "Locked",
    "header.unlocked": "{days} days left",
    "header.write": "Write a review",
    "search.results": "{count} results",
    "search.changeConditions": "Change conditions",
    "search.otherCountries": "See examples from other countries",
    "search.empty": "No souvenirs matched. Try adjusting your budget or transport method.",
    "gate.notice": "You can read the opening of every review. Post one and you get all of them in full for 30 days.",
    "gate.cta": "Unlock for a month",
    "gate.blurbLine1": "The rest and the failure story are", "gate.blurbLine1Short": "The rest is",
    "gate.blurbLine2": "unlocked by writing one review",
    "gate.readCta": "Read more",
    "unlock.title": "Unlock for one month",
    "unlock.stats": "{reviews} reviews / {souvenirs} products available now",
    "unlock.statsForCondition": "{reviews} match your conditions",
    "unlock.freeTitle": "Write one review",
    "unlock.freeNote": "30 days from your post",
    "unlock.later": "Later",
    "review.translate": "Translate",
    "review.showOriginal": "Show original",
    "review.translating": "Translating…",
    "review.machineTranslated": "Machine translated",
    "review.reaction": "Their reaction",
    "review.failure": "What went wrong",
    "ranking.title": "Rankings by category",
    "seo.reviewCount": "{count} reviews",
  },
  es: {
    "app.tagline": "Regalos que siempre aciertan, desde cualquier país",
    "app.title": "SouvenirMarket",
    "header.locked": "Bloqueado",
    "header.unlocked": "Quedan {days} días",
    "header.write": "Escribir reseña",
    "search.results": "{count} resultados",
    "search.changeConditions": "Cambiar condiciones",
    "search.otherCountries": "Ver ejemplos de otros países",
    "search.empty": "No hay resultados. Ajusta el presupuesto o el transporte.",
    "gate.notice": "Puedes leer el inicio de cada reseña. Publica una y las tendrás completas durante 30 días.",
    "gate.cta": "Desbloquear un mes",
    "gate.blurbLine1": "El resto y los fallos se", "gate.blurbLine1Short": "El resto se",
    "gate.blurbLine2": "desbloquean escribiendo una reseña",
    "gate.readCta": "Leer más",
    "unlock.title": "Desbloquear un mes",
    "unlock.stats": "{reviews} reseñas / {souvenirs} productos disponibles",
    "unlock.statsForCondition": "{reviews} coinciden con tus condiciones",
    "unlock.freeTitle": "Escribe una reseña",
    "unlock.freeNote": "30 días desde tu publicación",
    "unlock.later": "Más tarde",
    "review.translate": "Traducir",
    "review.showOriginal": "Ver original",
    "review.translating": "Traduciendo…",
    "review.machineTranslated": "Traducción automática",
    "review.reaction": "Su reacción",
    "review.failure": "Qué salió mal",
    "ranking.title": "Rankings por categoría",
    "seo.reviewCount": "{count} reseñas",
  },
  ko: {
    "app.tagline": "실패하지 않는 선물을, 전 세계에서",
    "app.title": "SouvenirMarket",
    "header.locked": "열람 제한 중",
    "header.unlocked": "{days}일 남음",
    "header.write": "리뷰 쓰기",
    "search.results": "검색 결과 {count}건",
    "search.changeConditions": "조건 변경",
    "search.otherCountries": "같은 조건의 다른 나라 사례 보기",
    "search.empty": "조건에 맞는 선물이 없습니다. 예산이나 이동 수단을 바꿔보세요.",
    "gate.notice": "리뷰의 앞부분은 누구나 읽을 수 있습니다. 1건 작성하면 30일간 전문을 볼 수 있습니다.",
    "gate.cta": "한 달 무제한 보기",
    "gate.blurbLine1": "나머지와 실패담은", "gate.blurbLine1Short": "나머지는",
    "gate.blurbLine2": "리뷰 1건을 쓰면 열람할 수 있습니다",
    "gate.readCta": "계속 읽기",
    "unlock.title": "한 달 무제한 보기",
    "unlock.stats": "현재 리뷰 {reviews}건 / 상품 {souvenirs}건",
    "unlock.statsForCondition": "이 조건에 일치 {reviews}건",
    "unlock.freeTitle": "리뷰 1건 작성",
    "unlock.freeNote": "작성일로부터 30일",
    "unlock.later": "나중에",
    "review.translate": "번역",
    "review.showOriginal": "원문 보기",
    "review.translating": "번역 중…",
    "review.machineTranslated": "기계 번역",
    "review.reaction": "받았을 때의 반응",
    "review.failure": "실패담",
    "ranking.title": "카테고리별 랭킹",
    "seo.reviewCount": "리뷰 {count}건",
  },
  fr: {
    "app.tagline": "Des cadeaux qui font mouche, partout dans le monde",
    "app.title": "SouvenirMarket",
    "header.locked": "Verrouillé",
    "header.unlocked": "{days} jours restants",
    "header.write": "Écrire un avis",
    "search.results": "{count} résultats",
    "search.changeConditions": "Modifier les critères",
    "search.otherCountries": "Voir des exemples d'autres pays",
    "search.empty": "Aucun résultat. Ajustez le budget ou le mode de transport.",
    "gate.notice": "Vous pouvez lire le début de chaque avis. Publiez-en un pour tout lire pendant 30 jours.",
    "gate.cta": "Débloquer un mois",
    "gate.blurbLine1": "La suite et les ratés sont", "gate.blurbLine1Short": "La suite est",
    "gate.blurbLine2": "débloqués en écrivant un avis",
    "gate.readCta": "Lire la suite",
    "unlock.title": "Débloquer un mois",
    "unlock.stats": "{reviews} avis / {souvenirs} produits disponibles",
    "unlock.statsForCondition": "{reviews} correspondent à vos critères",
    "unlock.freeTitle": "Écrire un avis",
    "unlock.freeNote": "30 jours à partir de votre publication",
    "unlock.later": "Plus tard",
    "review.translate": "Traduire",
    "review.showOriginal": "Voir l'original",
    "review.translating": "Traduction…",
    "review.machineTranslated": "Traduction automatique",
    "review.reaction": "Leur réaction",
    "review.failure": "Ce qui a mal tourné",
    "ranking.title": "Classements par catégorie",
    "seo.reviewCount": "{count} avis",
  },
  de: {
    "app.tagline": "Mitbringsel, die immer ankommen — weltweit",
    "app.title": "SouvenirMarket",
    "header.locked": "Gesperrt",
    "header.unlocked": "Noch {days} Tage",
    "header.write": "Bewertung schreiben",
    "search.results": "{count} Ergebnisse",
    "search.changeConditions": "Kriterien ändern",
    "search.otherCountries": "Beispiele aus anderen Ländern ansehen",
    "search.empty": "Keine Treffer. Passe Budget oder Transportart an.",
    "gate.notice": "Der Anfang jeder Bewertung ist frei. Schreibe eine und lies 30 Tage lang alles vollständig.",
    "gate.cta": "Einen Monat freischalten",
    "gate.blurbLine1": "Der Rest und die Pannen sind", "gate.blurbLine1Short": "Der Rest ist",
    "gate.blurbLine2": "mit einer Bewertung lesbar",
    "gate.readCta": "Weiterlesen",
    "unlock.title": "Einen Monat freischalten",
    "unlock.stats": "{reviews} Bewertungen / {souvenirs} Produkte verfügbar",
    "unlock.statsForCondition": "{reviews} passen zu deinen Kriterien",
    "unlock.freeTitle": "Eine Bewertung schreiben",
    "unlock.freeNote": "30 Tage ab deinem Beitrag",
    "unlock.later": "Später",
    "review.translate": "Übersetzen",
    "review.showOriginal": "Original anzeigen",
    "review.translating": "Übersetze…",
    "review.machineTranslated": "Maschinell übersetzt",
    "review.reaction": "Die Reaktion",
    "review.failure": "Was schiefging",
    "ranking.title": "Ranglisten nach Kategorie",
    "seo.reviewCount": "{count} Bewertungen",
  },
  it: {
    "app.tagline": "Regali che non sbagliano, da tutto il mondo",
    "app.title": "SouvenirMarket",
    "header.locked": "Bloccato",
    "header.unlocked": "{days} giorni rimasti",
    "header.write": "Scrivi una recensione",
    "search.results": "{count} risultati",
    "search.changeConditions": "Cambia criteri",
    "search.otherCountries": "Vedi esempi di altri paesi",
    "search.empty": "Nessun risultato. Modifica budget o trasporto.",
    "gate.notice": "Puoi leggere l\u2019inizio di ogni recensione. Scrivine una e le leggi tutte per 30 giorni.",
    "gate.cta": "Sblocca per un mese",
    "gate.blurbLine1": "Il resto e gli errori sono", "gate.blurbLine1Short": "Il resto è",
    "gate.blurbLine2": "sbloccati scrivendo una recensione",
    "gate.readCta": "Continua a leggere",
    "unlock.title": "Sblocca per un mese",
    "unlock.stats": "{reviews} recensioni / {souvenirs} prodotti disponibili",
    "unlock.statsForCondition": "{reviews} corrispondono ai tuoi criteri",
    "unlock.freeTitle": "Scrivi una recensione",
    "unlock.freeNote": "30 giorni dal tuo post",
    "unlock.later": "Più tardi",
    "review.translate": "Traduci",
    "review.showOriginal": "Mostra originale",
    "review.translating": "Traduzione…",
    "review.machineTranslated": "Tradotto automaticamente",
    "review.reaction": "La loro reazione",
    "review.failure": "Cosa è andato storto",
    "ranking.title": "Classifiche per categoria",
    "seo.reviewCount": "{count} recensioni",
  },
} as const satisfies Record<Locale, Record<string, string>>;

/** 文言を取得し、{name} 形式のプレースホルダを置換する。 */
export function translate(
  locale: Locale,
  key: MessageKey,
  params: Record<string, string | number> = {}
): string {
  const template = MESSAGES[locale][key] ?? MESSAGES.ja[key] ?? key;
  return Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    template as string
  );
}

// ---------------------------------------------------------------------------
// ドメイン列挙値のローカライズ
// ---------------------------------------------------------------------------

const COUNTRY_NAMES: Record<Locale, Record<CountryCode, string>> = {
  ja: { JP: "日本", US: "アメリカ", MX: "メキシコ", KR: "韓国", FR: "フランス", UK: "イギリス", DE: "ドイツ", IT: "イタリア", ES: "スペイン" },
  en: { JP: "Japan", US: "USA", MX: "Mexico", KR: "Korea", FR: "France", UK: "UK", DE: "Germany", IT: "Italy", ES: "Spain" },
  es: { JP: "Japón", US: "EE. UU.", MX: "México", KR: "Corea", FR: "Francia", UK: "Reino Unido", DE: "Alemania", IT: "Italia", ES: "España" },
  ko: { JP: "일본", US: "미국", MX: "멕시코", KR: "한국", FR: "프랑스", UK: "영국", DE: "독일", IT: "이탈리아", ES: "스페인" },
  fr: { JP: "Japon", US: "États-Unis", MX: "Mexique", KR: "Corée", FR: "France", UK: "Royaume-Uni", DE: "Allemagne", IT: "Italie", ES: "Espagne" },
  de: { JP: "Japan", US: "USA", MX: "Mexiko", KR: "Korea", FR: "Frankreich", UK: "GB", DE: "Deutschland", IT: "Italien", ES: "Spanien" },
  it: { JP: "Giappone", US: "USA", MX: "Messico", KR: "Corea", FR: "Francia", UK: "Regno Unito", DE: "Germania", IT: "Italia", ES: "Spagna" },
};

const RELATIONSHIP_NAMES: Record<Locale, Record<RelationshipType, string>> = {
  ja: { friend: "友人", colleague_boss: "同僚・上司", host_family: "ホストファミリー", business_partner: "取引先", family: "家族・親戚", spouse_family: "配偶者の家族", partner_family: "パートナーの家族", acquaintance: "知人・その他" },
  en: { friend: "Friend", colleague_boss: "Colleague / Boss", host_family: "Host family", business_partner: "Business partner", family: "Family", spouse_family: "Spouse's family", partner_family: "Partner's family", acquaintance: "Acquaintance" },
  es: { friend: "Amigo", colleague_boss: "Colega / Jefe", host_family: "Familia anfitriona", business_partner: "Socio comercial", family: "Familia", spouse_family: "Familia del cónyuge", partner_family: "Familia de la pareja", acquaintance: "Conocido" },
  ko: { friend: "친구", colleague_boss: "동료·상사", host_family: "호스트 패밀리", business_partner: "거래처", family: "가족·친척", spouse_family: "배우자의 가족", partner_family: "파트너의 가족", acquaintance: "지인·기타" },
  fr: { friend: "Ami", colleague_boss: "Collègue / Chef", host_family: "Famille d'accueil", business_partner: "Partenaire commercial", family: "Famille", spouse_family: "Belle-famille", partner_family: "Famille du partenaire", acquaintance: "Connaissance" },
  de: { friend: "Freund", colleague_boss: "Kollege / Chef", host_family: "Gastfamilie", business_partner: "Geschäftspartner", family: "Familie", spouse_family: "Familie des Ehepartners", partner_family: "Familie des Partners", acquaintance: "Bekannte" },
  it: { friend: "Amico", colleague_boss: "Collega / Capo", host_family: "Famiglia ospitante", business_partner: "Partner commerciale", family: "Famiglia", spouse_family: "Famiglia del coniuge", partner_family: "Famiglia del partner", acquaintance: "Conoscente" },
};

const PURPOSE_NAMES: Record<Locale, Record<PurposeType, string>> = {
  ja: { homecoming: "帰省", business_trip: "ビジネス出張", sightseeing_gift: "観光のプチギフト", thanks: "お礼", celebration: "お祝い", apology: "お詫び" },
  en: { homecoming: "Homecoming", business_trip: "Business trip", sightseeing_gift: "Travel gift", thanks: "Thank you", celebration: "Celebration", apology: "Apology" },
  es: { homecoming: "Regreso a casa", business_trip: "Viaje de negocios", sightseeing_gift: "Regalo de viaje", thanks: "Agradecimiento", celebration: "Celebración", apology: "Disculpa" },
  ko: { homecoming: "귀성", business_trip: "출장", sightseeing_gift: "관광 선물", thanks: "감사 인사", celebration: "축하", apology: "사과" },
  fr: { homecoming: "Retour au pays", business_trip: "Voyage d'affaires", sightseeing_gift: "Cadeau de voyage", thanks: "Remerciement", celebration: "Célébration", apology: "Excuses" },
  de: { homecoming: "Heimatbesuch", business_trip: "Geschäftsreise", sightseeing_gift: "Reisemitbringsel", thanks: "Dankeschön", celebration: "Feier", apology: "Entschuldigung" },
  it: { homecoming: "Ritorno a casa", business_trip: "Viaggio di lavoro", sightseeing_gift: "Regalo di viaggio", thanks: "Ringraziamento", celebration: "Celebrazione", apology: "Scuse" },
};

const TRANSPORT_NAMES: Record<Locale, Record<TransportMethod, string>> = {
  ja: { flight_carryon: "飛行機（手荷物のみ）", flight_checked: "飛行機（預け荷物OK）", train_or_car: "新幹線・車" },
  en: { flight_carryon: "Flight (carry-on only)", flight_checked: "Flight (checked bag)", train_or_car: "Train or car" },
  es: { flight_carryon: "Avión (solo equipaje de mano)", flight_checked: "Avión (equipaje facturado)", train_or_car: "Tren o coche" },
  ko: { flight_carryon: "비행기(기내 수하물만)", flight_checked: "비행기(위탁 수하물)", train_or_car: "기차·자동차" },
  fr: { flight_carryon: "Avion (bagage cabine)", flight_checked: "Avion (bagage en soute)", train_or_car: "Train ou voiture" },
  de: { flight_carryon: "Flug (nur Handgepäck)", flight_checked: "Flug (Aufgabegepäck)", train_or_car: "Bahn oder Auto" },
  it: { flight_carryon: "Aereo (solo bagaglio a mano)", flight_checked: "Aereo (bagaglio in stiva)", train_or_car: "Treno o auto" },
};

export function localizedCountry(locale: Locale, code: CountryCode): string {
  return COUNTRY_NAMES[locale][code];
}

export function localizedRelationship(locale: Locale, value: RelationshipType): string {
  return RELATIONSHIP_NAMES[locale][value];
}

export function localizedPurpose(locale: Locale, value: PurposeType): string {
  return PURPOSE_NAMES[locale][value];
}

export function localizedTransport(locale: Locale, value: TransportMethod): string {
  return TRANSPORT_NAMES[locale][value];
}
