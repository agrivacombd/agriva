export type SellerIntentPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string;
  englishIntro: string;
  audience: string[];
  benefits: string[];
  steps: string[];
  faqs: { question: string; answer: string }[];
  ctaLabel: string;
  ctaHref: string;
  serviceName: string;
  indexable: boolean;
};

export const SELLER_INTENT_PAGES: Record<string, SellerIntentPage> = {
  "become-a-seller": {
    slug: "become-a-seller",
    title: "AGRIVA-তে Seller হন | কৃষিপণ্য অনলাইনে বিক্রির আবেদন",
    description: "AGRIVA-তে কৃষিপণ্য বিক্রেতা হিসেবে আবেদন করুন। Seller onboarding, প্রয়োজনীয় তথ্য, পণ্য জমা ও অনুমোদনের ধাপ জানুন।",
    h1: "AGRIVA-তে কৃষিপণ্য Seller হিসেবে শুরু করুন",
    intro: "আপনি কৃষিপণ্য উৎপাদন, সরবরাহ বা বিক্রির সঙ্গে যুক্ত হলে AGRIVA-তে Seller হওয়ার জন্য আবেদন করতে পারেন। আবেদন যাচাই ও উপযুক্ত অনুমতি পাওয়ার পর প্রাসঙ্গিক বিক্রয় চ্যানেলে পণ্য জমা দিতে পারবেন।",
    englishIntro: "If you grow, supply, or trade agricultural products, you can apply to become an AGRIVA seller. Product publishing is available only after the relevant seller review and approval.",
    audience: ["কৃষি উপকরণ ও বীজ ব্যবসায়ী", "নার্সারি ও উদ্ভিদ বিক্রেতা", "ফসল উৎপাদক ও সংগ্রাহক", "পাইকারি সরবরাহকারী"],
    benefits: ["একটি AGRIVA account দিয়ে প্রাসঙ্গিক seller আবেদন শুরু", "পণ্য ও ব্যবসার তথ্য অনলাইনে উপস্থাপনের সুযোগ", "অনুমোদন ও listing review-এর নির্দিষ্ট ধাপ"],
    steps: ["AGRIVA account-এ লগইন বা account তৈরি করুন", "আপনার ব্যবসার ধরন অনুযায়ী seller application নির্বাচন করুন", "প্রয়োজনীয় তথ্য জমা দিয়ে application status দেখুন", "অনুমোদনের পর প্রাসঙ্গিক পণ্য listing জমা দিন"],
    faqs: [
      { question: "Seller হতে কি আগে account লাগবে?", answer: "হ্যাঁ। বিদ্যমান AGRIVA account দিয়ে লগইন করুন অথবা নতুন account তৈরি করে seller application শুরু করুন।" },
      { question: "আবেদন করলেই কি পণ্য বিক্রি শুরু হবে?", answer: "না। আবেদন যাচাই ও প্রয়োজনীয় seller permission অনুমোদনের পর পণ্য জমা দেওয়া যাবে। পণ্যও review সাপেক্ষে প্রকাশিত হয়।" },
      { question: "Marketplace ও Plant Market-এর অনুমতি কি এক?", answer: "না। Marketplace এবং Plant Market-এর seller permission আলাদা; আপনার ব্যবসার ধরন অনুযায়ী আবেদন করুন।" },
    ],
    ctaLabel: "Seller আবেদন শুরু করুন",
    ctaHref: "/sell-on-marketplace",
    serviceName: "AGRIVA seller onboarding",
    indexable: false,
  },
  "sell-online-bangladesh": {
    slug: "sell-online-bangladesh",
    title: "বাংলাদেশে অনলাইনে কৃষিপণ্য বিক্রি করুন | AGRIVA",
    description: "বাংলাদেশের কৃষি ব্যবসায়ী ও উৎপাদকদের জন্য অনলাইনে কৃষিপণ্য বিক্রির উপায়, listing প্রস্তুতি ও AGRIVA seller application জানুন।",
    h1: "বাংলাদেশে কৃষিপণ্য অনলাইনে বিক্রির পথ",
    intro: "বাংলাদেশের কৃষি ব্যবসায়ী, উৎপাদক ও সরবরাহকারীরা অনলাইনে পণ্যের তথ্য তুলে ধরতে পারেন। পণ্যের সঠিক বিবরণ, বাস্তব ছবি, মূল্য, একক ও stock তথ্য প্রস্তুত রেখে AGRIVA-তে উপযুক্ত seller application জমা দিন।",
    englishIntro: "Agricultural businesses in Bangladesh can present eligible products online with clear descriptions, genuine images, accurate prices, units, and stock information through AGRIVA's seller workflow.",
    audience: ["জেলা ও উপজেলা পর্যায়ের কৃষি ব্যবসা", "বীজ, সার ও কৃষি উপকরণ সরবরাহকারী", "নার্সারি ও উদ্ভিদ ব্যবসা", "ফসল ও খাদ্যশস্য সরবরাহকারী"],
    benefits: ["বাংলাদেশি কৃষি ক্রেতাদের জন্য পণ্যের তথ্য প্রকাশের সুযোগ", "পণ্যের ছবি, specification, unit ও stock সাজানোর কাঠামো", "Seller application থেকে review পর্যন্ত tracking"],
    steps: ["পণ্যের category ও বিক্রয় চ্যানেল নির্ধারণ করুন", "বাস্তব পণ্যের ছবি ও সঠিক specification প্রস্তুত করুন", "Seller application সম্পন্ন করুন", "অনুমোদনের পর listing জমা দিন"],
    faqs: [
      { question: "বাংলাদেশের সব জেলা থেকে আবেদন করা যাবে?", answer: "AGRIVA account থেকে আবেদন শুরু করা যায়। নির্দিষ্ট পণ্য বা সেবার সরবরাহ এলাকা ও অনুমোদন প্রযোজ্য ক্ষেত্রে যাচাই করা হবে।" },
      { question: "অনলাইনে বিক্রির জন্য কী তথ্য লাগবে?", answer: "পণ্যের নাম, category, বাস্তব ছবি, বিবরণ, unit, মূল্য ও stock-এর সঠিক তথ্য প্রস্তুত রাখুন।" },
      { question: "AGRIVA কি বিক্রির নিশ্চয়তা দেয়?", answer: "না। AGRIVA পণ্য উপস্থাপন ও buyer-seller যোগাযোগের সুযোগ দেয়; বিক্রির পরিমাণ বা ফলাফল নিশ্চিত করে না।" },
    ],
    ctaLabel: "অনলাইনে বিক্রি শুরু করতে আবেদন",
    ctaHref: "/sell-on-marketplace",
    serviceName: "Online agricultural selling in Bangladesh",
    indexable: false,
  },
  "sell-agricultural-products": {
    slug: "sell-agricultural-products",
    title: "কৃষিপণ্য বিক্রির অনলাইন Marketplace",
    description: "বীজ, সার, কৃষি উপকরণ, যন্ত্রপাতি ও অনুমোদিত কৃষিপণ্য AGRIVA Marketplace-এ তালিকাভুক্ত করার নিয়ম জানুন।",
    h1: "বিভিন্ন ধরনের কৃষিপণ্য অনলাইনে তালিকাভুক্ত করুন",
    intro: "বীজ, সার, মাটি ও উদ্ভিদ পুষ্টি উপকরণ, কৃষিযন্ত্র এবং অনুমোদিত কৃষিপণ্যের ব্যবসা থাকলে AGRIVA Marketplace seller হিসেবে আবেদন করুন। প্রতিটি listing-এ পণ্যের প্রকৃত বৈশিষ্ট্য ও প্রযোজ্য তথ্য দিন।",
    englishIntro: "AGRIVA Marketplace supports eligible agricultural product listings such as seeds, fertilizers, farm inputs, equipment, and other permitted goods, subject to seller and product review.",
    audience: ["বীজ ও চারা উপকরণ", "সার ও উদ্ভিদ পুষ্টি পণ্য", "কৃষি যন্ত্রপাতি ও সরঞ্জাম", "অনুমোদিত কৃষিপণ্য ও খাদ্যশস্য"],
    benefits: ["Category অনুযায়ী পণ্য সাজানোর সুযোগ", "ছবি, বিবরণ, মূল্য ও stock-সহ listing", "Admin review ও publication workflow"],
    steps: ["Marketplace seller application শুরু করুন", "ব্যবসা ও যোগাযোগের তথ্য দিন", "প্রতিটি পণ্যের নির্ভুল listing প্রস্তুত করুন", "Review ও approval-এর পর listing প্রকাশ করুন"],
    faqs: [
      { question: "কোন পণ্য Marketplace-এ দেওয়া যাবে?", answer: "Marketplace-এর নীতিমালায় অনুমোদিত কৃষিপণ্য জমা দেওয়া যায়। নিষিদ্ধ বা প্রযোজ্য আইনবিরোধী পণ্য গ্রহণযোগ্য নয়।" },
      { question: "একটি listing-এ কী কী তথ্য থাকা উচিত?", answer: "পণ্যের সঠিক নাম, category, ছবি, specification, unit, মূল্য ও stock উল্লেখ করুন।" },
      { question: "পণ্য কখন প্রকাশ হবে?", answer: "Seller permission এবং product review সম্পন্ন হয়ে অনুমোদিত হলে listing প্রকাশ করা হবে।" },
    ],
    ctaLabel: "Marketplace Seller আবেদন",
    ctaHref: "/sell-on-marketplace",
    serviceName: "AGRIVA agricultural product marketplace listing",
    indexable: false,
  },
  "become-agro-dealer": {
    slug: "become-agro-dealer",
    title: "কৃষি উপকরণের Dealer হিসেবে আবেদন | AGRIVA",
    description: "বীজ, সার ও কৃষি উপকরণের dealer বা distributor হলে AGRIVA-তে seller application ও পণ্য listing-এর ধাপ জানুন।",
    h1: "কৃষি উপকরণের Dealer ও Distributor হিসেবে যুক্ত হন",
    intro: "বীজ, সার, কৃষি উপকরণ বা অনুমোদিত farm input-এর dealer কিংবা distributor হলে আপনার ব্যবসার প্রকৃত পরিচয় ও পণ্যের তথ্য দিয়ে AGRIVA Marketplace-এ আবেদন করতে পারেন। কোনো brand authorization বা লাইসেন্স থাকলে প্রযোজ্য ক্ষেত্রে যাচাইয়ের জন্য প্রস্তুত রাখুন।",
    englishIntro: "Dealers and distributors of seeds, fertilizers, and eligible farm inputs can apply to list products on AGRIVA. Any required licence or brand authorization must be genuine and may be reviewed where applicable.",
    audience: ["অনুমোদিত বীজ dealer", "সার ও উদ্ভিদ পুষ্টি distributor", "কৃষি যন্ত্রপাতির dealer", "কৃষি উপকরণ সরবরাহকারী প্রতিষ্ঠান"],
    benefits: ["ব্যবসার ধরন অনুযায়ী seller review", "পণ্যের specification ও brand তথ্য উপস্থাপন", "অনুমোদিত listing পরিচালনার সুযোগ"],
    steps: ["Marketplace seller application খুলুন", "Dealer বা distributor পরিচয় সঠিকভাবে উল্লেখ করুন", "প্রযোজ্য business ও authorization documents জমা দিন", "Review শেষে অনুমোদিত পণ্য listing করুন"],
    faqs: [
      { question: "Dealer হতে কি trade licence বাধ্যতামূলক?", answer: "প্রয়োজনীয় কাগজপত্র ব্যবসার ধরন ও প্রযোজ্য নিয়ম অনুযায়ী নির্ধারিত হয়। আবেদন ফর্মে চাওয়া তথ্য সঠিকভাবে দিন।" },
      { question: "Brand authorization ছাড়া brand-এর dealer দাবি করা যাবে?", answer: "না। অনুমোদন বা dealership সম্পর্কের দাবি কেবল সত্য ও যাচাইযোগ্য হলে উল্লেখ করুন।" },
      { question: "Dealer application কি বিক্রির অনুমতি নিশ্চিত করে?", answer: "না। আবেদন যাচাই এবং প্রাসঙ্গিক seller ও product approval প্রয়োজন।" },
    ],
    ctaLabel: "Dealer Seller আবেদন",
    ctaHref: "/sell-on-marketplace",
    serviceName: "AGRIVA agro dealer seller application",
    indexable: true,
  },
  "agriculture-wholesale-marketplace": {
    slug: "agriculture-wholesale-marketplace",
    title: "কৃষিপণ্যের পাইকারি Marketplace | AGRIVA",
    description: "কৃষিপণ্যের পাইকারি ক্রেতা ও সরবরাহকারীদের জন্য AGRIVA-তে পণ্য, bulk demand ও wholesale যোগাযোগের সুযোগ জানুন।",
    h1: "কৃষিপণ্যের পাইকারি ক্রেতা ও সরবরাহকারীদের সংযোগ",
    intro: "বড় পরিমাণে কৃষিপণ্য কেনাবেচার ক্ষেত্রে পণ্যের grade, পরিমাণ, unit, delivery location ও প্রয়োজনীয় সময় পরিষ্কারভাবে উল্লেখ করা জরুরি। AGRIVA-তে উপলভ্য Marketplace ও buyer-demand workflow ব্যবহার করে উপযুক্ত পণ্য বা চাহিদা খুঁজুন।",
    englishIntro: "For wholesale agricultural trade, make product grade, quantity, unit, delivery location, and timing explicit. Use AGRIVA's available marketplace and buyer-demand workflows to discover relevant listings and requests.",
    audience: ["পাইকারি কৃষিপণ্য সরবরাহকারী", "Retail ও institutional buyer", "কৃষিপণ্য সংগ্রাহক ও wholesaler", "Bulk order অনুসন্ধানকারী ব্যবসা"],
    benefits: ["পণ্যের পরিমাণ ও unit স্পষ্টভাবে উপস্থাপন", "উপলভ্য buyer demand খোঁজার সুযোগ", "প্রয়োজন অনুযায়ী custom order বা quotation workflow ব্যবহার"],
    steps: ["Marketplace-এ পণ্য ও category খুঁজুন", "Bulk requirement থাকলে buyer demand বা custom order দেখুন", "পরিমাণ, grade ও delivery terms যাচাই করুন", "লেনদেনের আগে seller ও পণ্যের তথ্য নিশ্চিত করুন"],
    faqs: [
      { question: "সব পণ্যে কি wholesale price আছে?", answer: "না। মূল্য ও bulk availability listing বা seller-এর দেওয়া তথ্যের ওপর নির্ভর করে; প্রয়োজন হলে quotation চাইতে হবে।" },
      { question: "Bulk order-এর আগে কী যাচাই করব?", answer: "পণ্যের grade, পরিমাণ, unit, stock, delivery location, সময় ও মোট মূল্য নিশ্চিত করুন।" },
      { question: "AGRIVA কি wholesale transaction guarantee করে?", answer: "না। AGRIVA discovery ও যোগাযোগের workflow দেয়; ক্রেতা ও বিক্রেতাকে শর্ত ও লেনদেন নিজ দায়িত্বে নিশ্চিত করতে হবে।" },
    ],
    ctaLabel: "কৃষিপণ্যের Marketplace দেখুন",
    ctaHref: "/krishi-bazar",
    serviceName: "AGRIVA agricultural wholesale marketplace discovery",
    indexable: true,
  },
  "sell-farm-products": {
    slug: "sell-farm-products",
    title: "নিজের খামারের পণ্য বিক্রি করুন | AGRIVA",
    description: "খামারের উৎপাদিত ফসল, শস্য ও কৃষিপণ্য বিক্রির জন্য AGRIVA Sell Harvest workflow ও seller application জানুন।",
    h1: "খামারের উৎপাদিত পণ্য অনলাইনে উপস্থাপন করুন",
    intro: "নিজের খামার বা উৎপাদন থেকে পাওয়া ফসল, শস্য ও কৃষিপণ্য বিক্রি করতে চাইলে পণ্যের পরিমাণ, মান, harvest সময়, unit ও সম্ভাব্য সরবরাহ এলাকা নির্ভুলভাবে জানান। উপযুক্ত Sell Harvest বা Marketplace workflow বেছে নিন।",
    englishIntro: "Farmers and producers can present eligible harvests with accurate quantity, quality, harvest timing, unit, and supply-area details using AGRIVA's relevant selling workflow.",
    audience: ["ধান ও খাদ্যশস্য উৎপাদক", "সবজি ও ফল চাষি", "খামারভিত্তিক কৃষিপণ্য উৎপাদক", "ফসল সংগ্রহকারী ও সরবরাহকারী"],
    benefits: ["ফসলের পরিমাণ ও harvest timing উল্লেখ", "পণ্যের grade ও unit স্পষ্ট করা", "উপযুক্ত buyer demand খোঁজার সুযোগ"],
    steps: ["আপনার পণ্যের ধরন নির্ধারণ করুন", "পরিমাণ, grade, ছবি ও harvest তথ্য প্রস্তুত করুন", "Sell Harvest বা প্রযোজ্য seller workflow-এ তথ্য জমা দিন", "Buyer-এর সঙ্গে সরবরাহের শর্ত নিশ্চিত করুন"],
    faqs: [
      { question: "ফসল বিক্রির জন্য কি Marketplace seller হতে হবে?", answer: "সব ক্ষেত্রে নয়। ফসলের ধরন অনুযায়ী Sell Harvest বা Marketplace-এর উপযুক্ত workflow ব্যবহার করুন।" },
      { question: "Harvest listing-এ কোন তথ্য জরুরি?", answer: "ফসলের নাম, পরিমাণ, unit, grade বা মান, harvest সময়, ছবি এবং সরবরাহ এলাকা উল্লেখ করুন।" },
      { question: "AGRIVA কি ফসলের ক্রেতা নিশ্চিত করে?", answer: "না। Buyer demand ও marketplace discovery সুযোগ দিতে পারে, তবে ক্রেতা বা বিক্রির নিশ্চয়তা দেয় না।" },
    ],
    ctaLabel: "Sell Harvest দেখুন",
    ctaHref: "/sell-harvest",
    serviceName: "AGRIVA farm harvest selling",
    indexable: true,
  },
  "sell-seeds-online": {
    slug: "sell-seeds-online",
    title: "অনলাইনে বীজ বিক্রি করুন",
    description: "বীজ উৎপাদক, importer ও dealer-দের জন্য AGRIVA-তে seed product listing, প্রয়োজনীয় তথ্য ও seller approval-এর ধাপ।",
    h1: "বীজের পণ্য অনলাইনে তালিকাভুক্ত করুন",
    intro: "বীজ বিক্রির listing-এ ফসল বা জাতের নাম, প্যাকেটের পরিমাণ, lot বা batch তথ্য (প্রযোজ্য হলে), অঙ্কুরোদগম বা quality সংক্রান্ত যাচাইযোগ্য তথ্য এবং বপনের নির্দেশনা সঠিকভাবে দিন। অনুমোদন ছাড়া কোনো certification বা ফলনের দাবি করবেন না।",
    englishIntro: "Seed sellers should provide accurate crop or variety names, pack size, batch details where applicable, and verifiable quality information. Do not publish unsupported certification, germination, or yield claims.",
    audience: ["বীজ উৎপাদক ও প্রক্রিয়াজাতকারী", "অনুমোদিত seed dealer", "বীজ importer ও distributor", "স্থানীয় seed retailer"],
    benefits: ["বীজের variety ও pack size স্পষ্টভাবে দেখানো", "পণ্যের ছবি ও যাচাইযোগ্য specification যোগ", "Marketplace seller ও product review workflow"],
    steps: ["Marketplace seller হিসেবে আবেদন করুন", "বীজের variety, pack size ও source information প্রস্তুত করুন", "প্রযোজ্য certification বা batch details সত্যভাবে দিন", "Approval-এর পর seed listing প্রকাশের জন্য জমা দিন"],
    faqs: [
      { question: "বীজ listing-এ variety name কেন জরুরি?", answer: "ক্রেতাকে সঠিক বীজ শনাক্ত করতে variety বা crop name, pack size ও প্রাসঙ্গিক specification পরিষ্কার থাকা দরকার।" },
      { question: "Germination বা yield percentage লিখতে পারব?", answer: "শুধু নির্ভরযোগ্য, যাচাইযোগ্য প্রমাণ থাকলে লিখুন। অনুমানভিত্তিক বা নিশ্চয়তামূলক দাবি করবেন না।" },
      { question: "সব seed seller কি সঙ্গে সঙ্গে listing প্রকাশ করতে পারবেন?", answer: "না। Seller permission এবং product review সম্পন্ন হওয়ার পর অনুমোদিত listing প্রকাশিত হবে।" },
    ],
    ctaLabel: "Seed Seller আবেদন",
    ctaHref: "/sell-on-marketplace",
    serviceName: "AGRIVA online seed selling",
    indexable: true,
  },
};

export function getSellerIntentPage(slug: string) {
  return SELLER_INTENT_PAGES[slug];
}

export function getSellerIntentMetadata(slug: string) {
  const page = getSellerIntentPage(slug);
  if (!page) return {};
  const url = `https://agriva.com.bd/${page.slug}`;
  return {
    // Titles that already contain the brand must bypass the root layout suffix.
    title: page.title.endsWith("| AGRIVA") ? { absolute: page.title } : page.title,
    description: page.description,
    alternates: { canonical: `/${page.slug}` },
    openGraph: {
      type: "website" as const,
      locale: "bn_BD",
      siteName: "AGRIVA",
      url,
      title: page.title,
      description: page.description,
    },
    twitter: { card: "summary" as const, title: page.title, description: page.description },
    robots: { index: page.indexable, follow: true },
  };
}
