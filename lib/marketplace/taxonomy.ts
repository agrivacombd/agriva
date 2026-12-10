import { Carrot, Leaf, Package, ShieldCheck, Sprout, Wheat, Wrench } from "lucide-react";

export const MARKETPLACE_CATEGORIES = [
  { slug: "seeds", name: "বীজ", description: "ধান, সবজি ও মৌসুমি ফসলের বীজ", icon: Sprout, match: ["বীজ", "seed", "seeds"], subcategories: [
    { slug: "rice-seeds", name: "ধানের বীজ", description: "ধান চাষের জন্য বীজের পণ্য ও সংশ্লিষ্ট তথ্য দেখুন।", match: ["ধান", "rice"] },
    { slug: "vegetable-seeds", name: "সবজির বীজ", description: "বিভিন্ন সবজি চাষের বীজের তালিকা ও পণ্যের বিবরণ দেখুন।", match: ["সবজি", "vegetable"] },
  ] },
  { slug: "fertilizer", name: "সার", description: "জৈব, রাসায়নিক ও মাটির পুষ্টি উপকরণ", icon: Leaf, match: ["সার", "fertilizer", "fertiliser"], subcategories: [
    { slug: "organic-fertilizer", name: "জৈব সার", description: "মাটির পরিচর্যা ও পুষ্টি ব্যবস্থাপনায় ব্যবহৃত জৈব সারের পণ্য দেখুন।", match: ["জৈব", "organic"] },
    { slug: "chemical-fertilizer", name: "রাসায়নিক সার", description: "ফসলের পুষ্টি ব্যবস্থাপনায় ব্যবহৃত রাসায়নিক সারের পণ্য ও তথ্য দেখুন।", match: ["রাসায়নিক", "chemical"] },
  ] },
  { slug: "crop-protection", name: "ফসল সুরক্ষা", description: "ফসলের রোগবালাই ও পোকা ব্যবস্থাপনার উপকরণ", icon: ShieldCheck, match: ["কীটনাশক", "ছত্রাকনাশক", "ফসল সুরক্ষা", "pesticide", "crop protection"], subcategories: [
    { slug: "pesticides", name: "কীটনাশক", description: "ফসলের পোকা ব্যবস্থাপনায় ব্যবহৃত কীটনাশকের পণ্য ও লেবেল-সংক্রান্ত তথ্য দেখুন।", match: ["কীটনাশক", "pesticide"] },
    { slug: "fungicides", name: "ছত্রাকনাশক", description: "ফসলের ছত্রাকজনিত রোগ ব্যবস্থাপনায় ব্যবহৃত পণ্যের তালিকা দেখুন।", match: ["ছত্রাকনাশক", "fungicide"] },
  ] },
  { slug: "tools-equipment", name: "কৃষি যন্ত্রপাতি", description: "চাষাবাদ, সেচ ও ফসল সংগ্রহের যন্ত্র", icon: Wrench, match: ["যন্ত্র", "যন্ত্রপাতি", "equipment", "tools", "machinery"], subcategories: [
    { slug: "irrigation", name: "সেচ সরঞ্জাম", description: "জমিতে পানি সরবরাহ ও সেচ ব্যবস্থাপনার সরঞ্জামের পণ্য দেখুন।", match: ["সেচ", "irrigation"] },
    { slug: "farm-tools", name: "চাষাবাদের সরঞ্জাম", description: "চাষাবাদ ও কৃষিকাজে ব্যবহৃত সরঞ্জামের পণ্য ও বিবরণ দেখুন।", match: ["সরঞ্জাম", "tools"] },
  ] },
  { slug: "produce", name: "তাজা কৃষিপণ্য", description: "ধান, শস্য, সবজি, ফল ও মৌসুমি উৎপাদন", icon: Carrot, match: ["শস্য", "সবজি", "ফল", "ধান", "produce", "vegetable", "fruit", "grain"], subcategories: [
    { slug: "vegetables", name: "সবজি", description: "তাজা সবজি ও উপলভ্য কৃষিপণ্যের তালিকা দেখুন।", match: ["সবজি", "vegetable"] },
    { slug: "fruits", name: "ফল", description: "মৌসুমি ফল ও উপলভ্য কৃষিপণ্যের তালিকা দেখুন।", match: ["ফল", "fruit"] },
    { slug: "grains", name: "শস্য ও ধান", description: "শস্য ও ধানজাত কৃষিপণ্যের তালিকা এবং পণ্যের বিবরণ দেখুন।", match: ["শস্য", "ধান", "grain", "rice"] },
  ] },
  { slug: "animal-feed", name: "পশুখাদ্য", description: "গবাদিপশু ও পোলট্রির খাদ্য", icon: Package, match: ["পশুখাদ্য", "feed", "animal"], subcategories: [
    { slug: "poultry-feed", name: "পোলট্রি ফিড", description: "পোলট্রি পালনে ব্যবহৃত ফিডের পণ্য ও প্যাকেটের তথ্য দেখুন।", match: ["পোলট্রি", "poultry"] },
    { slug: "cattle-feed", name: "গবাদিপশুর খাদ্য", description: "গবাদিপশুর খাদ্য পণ্য ও প্যাকেটের তথ্য দেখুন।", match: ["গবাদিপশু", "cattle"] },
  ] },
  { slug: "premium-food-grains", name: "প্রিমিয়াম খাদ্য ও শস্য", description: "চিয়া সিড, কালো চাল, লাল চাল, ব্রাউন রাইস ও অন্যান্য প্রিমিয়াম খাদ্যশস্য", icon: Wheat, match: ["premium", "food grains", "food-grains", "superfood", "superfoods", "chia", "চিয়া", "black rice", "কালো চাল", "red rice", "লাল চাল", "brown rice", "ব্রাউন রাইস", "basmati", "বাসমতি", "কালিজিরা", "চিনিগুঁড়া", "বাদাম", "খেজুর", "মধু"], subcategories: [
    { slug: "premium-rice", name: "প্রিমিয়াম চাল", description: "কালো চাল, লাল চাল, ব্রাউন রাইস, বাসমতি ও অন্যান্য প্রিমিয়াম চালের পণ্য দেখুন।", match: ["rice", "চাল", "black rice", "কালো চাল", "red rice", "লাল চাল", "brown rice", "ব্রাউন রাইস", "বাসমতি", "basmati", "কালিজিরা", "চিনিগুঁড়া"] },
    { slug: "edible-seeds", name: "খাদ্যোপযোগী সিডস", description: "খাওয়ার উপযোগী চিয়া সিড ও অন্যান্য খাদ্যবীজের প্যাকেটজাত পণ্য দেখুন; বপনের বীজ থেকে আলাদা।", match: ["chia", "চিয়া", "edible seeds", "খাদ্যোপযোগী", "flax", "ফ্ল্যাক্স", "pumpkin", "সিড", "seed"] },
    { slug: "nuts-dried-fruit", name: "বাদাম ও শুকনো ফল", description: "বাদাম, খেজুর ও শুকনো ফলের প্যাকেটজাত পণ্য দেখুন।", match: ["বাদাম", "nuts", "almond", "cashew", "খেজুর", "dates", "dried fruit"] },
    { slug: "honey-natural-foods", name: "মধু ও প্রাকৃতিক খাদ্য", description: "মধু ও অন্যান্য প্যাকেটজাত প্রাকৃতিক খাদ্যপণ্যের বিবরণ দেখুন।", match: ["মধু", "honey", "natural food"] },
  ] },
] as const;

export type MarketplaceEditorialGuide = {
  heading: string;
  paragraphs: string[];
  checklist: { title: string; description: string }[];
  faqs: { question: string; answer: string }[];
  links?: { label: string; href: string }[];
  metaDescription?: string;
};

export const MARKETPLACE_CATEGORY_GUIDES: Record<string, MarketplaceEditorialGuide> = {
  "premium-food-grains": {
    heading: "খাদ্যপণ্য কেনার আগে প্যাকেটের তথ্য যাচাই করুন",
    paragraphs: [
      "এই বিভাগে খাদ্য হিসেবে ব্যবহারের জন্য তালিকাভুক্ত প্রিমিয়াম চাল, চিয়া সিড ও অন্যান্য প্যাকেটজাত পণ্য থাকতে পারে। প্রতিটি পণ্যের নাম, উপাদান, নেট ওজন, ব্র্যান্ড বা উৎপাদক, সংরক্ষণবিধি এবং উৎপাদন/মেয়াদসংক্রান্ত তথ্য পণ্যের লেবেল ও বিবরণে মিলিয়ে নিন।",
      "খাদ্যোপযোগী সিডস আর জমিতে বপনের বীজ এক জিনিস নয়। খাদ্যপণ্য খাওয়ার জন্য; বপনের বীজের ক্ষেত্রে জাত, উৎস, অঙ্কুরোদগম, বিশুদ্ধতা ও স্থানীয় চাষের উপযোগিতা আলাদাভাবে যাচাই করতে হয়। কোনো পণ্যকে বপনের বীজ ধরে নেবেন না, যদি না listing ও প্যাকেটের তথ্য তা স্পষ্ট করে।",
    ],
    checklist: [
      { title: "প্যাকেট ও উপাদান", description: "নেট ওজন, ingredients, উৎপাদন/মেয়াদ, সংরক্ষণ নির্দেশনা ও প্যাকেটের অখণ্ডতা দেখুন।" },
      { title: "দাম ও পরিমাণ", description: "প্যাক সাইজ, এককপ্রতি মূল্য, ডেলিভারির তথ্য ও checkout-এর মোট হিসাব তুলনা করুন।" },
      { title: "উৎস ও বিক্রেতা", description: "ব্র্যান্ড, উৎপত্তি এবং listing-এ দেওয়া বিক্রেতার তথ্য ও শর্ত যাচাই করুন।" },
    ],
    faqs: [
      { question: "খাদ্যোপযোগী সিডস কি জমিতে বপন করা যাবে?", answer: "না, শুধু নাম দেখে বপনের উপযোগিতা ধরে নেওয়া যাবে না। খাদ্য হিসেবে বিক্রির সিডস ও কৃষিকাজে বপনের বীজের মানদণ্ড আলাদা। বপনের জন্য স্পষ্টভাবে seed হিসেবে তালিকাভুক্ত পণ্য এবং জাত, উৎস ও অঙ্কুরোদগমের তথ্য যাচাই করুন।" },
      { question: "প্রিমিয়াম খাদ্যপণ্য কেনার আগে কী দেখব?", answer: "পণ্যের উপাদান, নেট ওজন, ব্র্যান্ড/উৎপাদক, উৎপাদন ও মেয়াদ, সংরক্ষণবিধি, প্রদর্শিত মূল্য এবং বিক্রেতার শর্ত মিলিয়ে নিন।" },
    ],
    links: [
      { label: "সব কৃষিপণ্য দেখুন", href: "/marketplace" },
      { label: "খাদ্যোপযোগী সিডস দেখুন", href: "/marketplace/category/premium-food-grains/edible-seeds" },
    ],
  },
};

export const MARKETPLACE_SUBCATEGORY_GUIDES: Record<string, MarketplaceEditorialGuide> = {
  "seeds/vegetable-seeds": {
    heading: "সবজির বীজ বাছাইয়ের আগে যা যাচাই করবেন",
    metaDescription: "সবজির বীজের পণ্য দেখুন। জাত, মৌসুম, প্যাকেটের ওজন, অঙ্কুরোদগম ও মেয়াদ যাচাই করে এলাকার উপযোগী বীজ বাছুন।",
    paragraphs: [
      "সবজির বীজ কেনার আগে কোন ফসল, কোন মৌসুমে এবং কত জায়গায় চাষ করবেন তা ঠিক করুন। জাতের নাম, প্যাকেটের পরিমাণ, বীজের উৎস, লট/ব্যাচ, উৎপাদন ও মেয়াদসংক্রান্ত তথ্য এবং অঙ্কুরোদগমের বিবরণ listing বা প্যাকেটে মিলিয়ে নিন।",
      "একই সবজির সব জাত সব এলাকা, আবহাওয়া বা চাষপদ্ধতির জন্য সমান উপযোগী নয়। জমি বা টবের জায়গা, পানি, আলো, স্থানীয় মৌসুম এবং আপনার উৎপাদনের উদ্দেশ্য বিবেচনা করুন। প্রয়োজন হলে স্থানীয় কৃষি পরামর্শ নিয়ে জাত নির্বাচন করুন।",
    ],
    checklist: [
      { title: "ফসল ও মৌসুম", description: "কোন সবজি, কখন এবং জমি নাকি টবে চাষ করবেন—আগে ঠিক করুন।" },
      { title: "প্যাকেটের তথ্য", description: "জাত, উৎস, লট/ব্যাচ, প্যাকেটের ওজন, মেয়াদ ও অঙ্কুরোদগমের বিবরণ দেখুন।" },
      { title: "স্থানীয় উপযোগিতা", description: "এলাকার আবহাওয়া, মাটি, পানি ও চাষপদ্ধতির সঙ্গে জাতটি মেলে কি না যাচাই করুন।" },
    ],
    faqs: [
      { question: "কোন সবজির বীজ আমার এলাকার জন্য উপযুক্ত?", answer: "ফসলের মৌসুম, স্থানীয় আবহাওয়া, মাটি, পানি ও চাষের জায়গার ওপর উপযোগিতা নির্ভর করে। নির্দিষ্ট জাত বেছে নেওয়ার আগে প্যাকেটের নির্দেশনা এবং স্থানীয় কৃষি পরামর্শ মিলিয়ে নিন।" },
      { question: "সবজির বীজের প্যাকেট কেনার আগে কী দেখব?", answer: "জাতের নাম, উৎস, লট/ব্যাচ, নেট ওজন, উৎপাদন ও মেয়াদ, অঙ্কুরোদগমের তথ্য এবং সংরক্ষণ নির্দেশনা যাচাই করুন। তথ্য অসম্পূর্ণ হলে বিক্রেতার কাছে জেনে নিন।" },
    ],
    links: [
      { label: "সব বীজের পণ্য দেখুন", href: "/marketplace/category/seeds" },
      { label: "AGRIVA Marketplace", href: "/marketplace" },
    ],
  },
  "seeds/rice-seeds": {
    heading: "ধানের বীজ বাছাইয়ের আগে যে তথ্যগুলো মিলিয়ে নেবেন",
    metaDescription: "ধানের বীজের তালিকা দেখুন। জাত, উৎস, প্যাকেটের ওজন, অঙ্কুরোদগম ও প্রাপ্যতা যাচাই করে স্থানীয় মৌসুমের সঙ্গে মিলিয়ে নিন।",
    paragraphs: [
      "ধানের বীজ কেনার সময় জাতের নাম, বীজের উৎস, লট বা ব্যাচ, প্যাকেটের ওজন এবং উৎপাদন/মেয়াদসংক্রান্ত তথ্য দেখুন। listing-এ অঙ্কুরোদগম বা বিশুদ্ধতার তথ্য থাকলে তা পড়ুন; তথ্য না থাকলে অনুমান না করে বিক্রেতার কাছে জেনে নিন।",
      "কোন জাত উপযুক্ত হবে তা এলাকা, মৌসুম, জমির ধরন, সেচের সুবিধা ও স্থানীয় কৃষি পরামর্শের ওপর নির্ভর করে। অনলাইনে তালিকাভুক্ত কোনো জাতকে সব জমি বা সব মৌসুমের জন্য উপযুক্ত ধরে নেবেন না। বপনের আগে স্থানীয় কৃষি কর্মকর্তা বা নির্ভরযোগ্য কৃষি নির্দেশনার সঙ্গে মিলিয়ে নিন।",
    ],
    checklist: [
      { title: "জাত ও মৌসুম", description: "জাতের পরিচয়, ফসলের মৌসুম এবং আপনার এলাকার উপযোগিতা যাচাই করুন।" },
      { title: "বীজের মান", description: "উৎস, লট/ব্যাচ, প্যাকেটের সিল, অঙ্কুরোদগম ও বিশুদ্ধতার তথ্য মিলিয়ে নিন।" },
      { title: "পরিমাণ", description: "জমির আয়তন ও যাচাই করা বীজের হার দিয়ে প্রয়োজনীয় পরিমাণ হিসাব করুন।" },
    ],
    faqs: [
      { question: "ধানের জন্য কোন বীজের জাত ভালো?", answer: "একটি জাত সবার জন্য ভালো নয়। আপনার এলাকা, মৌসুম, জমি, সেচ ও স্থানীয় কৃষি পরামর্শ অনুযায়ী জাত নির্বাচন করুন এবং প্যাকেটের জাত-পরিচয় যাচাই করুন।" },
      { question: "ধানের বীজ কতটুকু লাগবে কীভাবে হিসাব করব?", answer: "জমির আয়তন ও সংশ্লিষ্ট জাত/বপন পদ্ধতির জন্য যাচাই করা বীজের হার ব্যবহার করুন। AGRIVA Seed Rate Calculator-এ জমির একক ও বীজের হার দিয়ে আনুমানিক পরিমাণ হিসাব করা যায়।" },
    ],
    links: [
      { label: "বীজের পরিমাণ হিসাব করুন", href: "/seed-rate-calculator" },
      { label: "ধান চাষের ধাপভিত্তিক গাইড", href: "/learn/rice-cultivation" },
      { label: "কালো ধানের বীজের পণ্য দেখুন", href: "/marketplace/black-rice-seeds" },
    ],
  },
  "premium-food-grains/edible-seeds": {
    heading: "খাদ্য হিসেবে ব্যবহারের সিডস চিনে কিনুন",
    metaDescription: "চিয়া ও অন্যান্য খাদ্যোপযোগী সিডসের প্যাকেটজাত পণ্য দেখুন। উপাদান, নেট ওজন, মেয়াদ ও সংরক্ষণবিধি যাচাই করুন।",
    paragraphs: [
      "চিয়া সিড, ফ্ল্যাক্স সিড বা অন্য খাদ্যোপযোগী সিডস প্যাকেটজাত খাদ্যপণ্য হিসেবে তালিকাভুক্ত হতে পারে। এগুলোকে কৃষিজমিতে বপনের জন্য প্রস্তুত বা প্রত্যয়িত বীজ ধরে নেওয়া ঠিক নয়। বপনের উদ্দেশ্যে কিনলে listing ও প্যাকেটের তথ্য থেকে সেই ব্যবহার স্পষ্টভাবে নিশ্চিত করুন।",
      "খাদ্যপণ্য কেনার আগে ingredients, নেট ওজন, ব্র্যান্ড/উৎপাদক, উৎপাদন ও মেয়াদ, সংরক্ষণ নির্দেশনা এবং প্যাকেটের অখণ্ডতা দেখুন। স্বাস্থ্য বা চিকিৎসাসংক্রান্ত কোনো দাবি থাকলে সেটিকে পণ্যের তালিকা দেখে নিশ্চিত তথ্য ধরে নেবেন না।",
    ],
    checklist: [
      { title: "ব্যবহারের উদ্দেশ্য", description: "খাদ্য হিসেবে ব্যবহারের পণ্য নাকি বপনের বীজ—listing ও লেবেল থেকে নিশ্চিত হন।" },
      { title: "লেবেল", description: "উপাদান, নেট ওজন, মেয়াদ, উৎপাদক এবং সংরক্ষণ নির্দেশনা পড়ুন।" },
      { title: "অর্ডারের আগে", description: "প্রদর্শিত মূল্য, প্যাক সাইজ, বিক্রেতার শর্ত ও checkout-এর মোট হিসাব মিলিয়ে নিন।" },
    ],
    faqs: [
      { question: "চিয়া সিড কি ধান বা সবজির বীজের মতো বপনের বীজ?", answer: "খাদ্য হিসেবে তালিকাভুক্ত চিয়া সিডকে বপনের বীজ ধরে নেওয়া যাবে না। চাষের জন্য হলে স্পষ্টভাবে বপনের উপযোগী হিসেবে তালিকাভুক্ত পণ্য, জাত ও বীজের মান যাচাই করুন।" },
      { question: "খাদ্যোপযোগী সিডস কেনার সময় কোন তথ্য জরুরি?", answer: "উপাদান, নেট ওজন, উৎপাদক/ব্র্যান্ড, উৎপাদন ও মেয়াদ, সংরক্ষণ নির্দেশনা, প্রদর্শিত মূল্য এবং বিক্রেতার শর্ত যাচাই করুন।" },
    ],
    links: [
      { label: "প্রিমিয়াম খাদ্য ও শস্যের সব পণ্য", href: "/marketplace/category/premium-food-grains" },
      { label: "AGRIVA Marketplace", href: "/marketplace" },
    ],
  },
};

export function getMarketplaceCategoryGuide(categorySlug: string) {
  return MARKETPLACE_CATEGORY_GUIDES[categorySlug];
}

export function getMarketplaceSubcategoryGuide(categorySlug: string, subcategorySlug: string) {
  return MARKETPLACE_SUBCATEGORY_GUIDES[`${categorySlug}/${subcategorySlug}`];
}

export function slugifyProductName(value: string) {
  return value.normalize("NFKC").trim().toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

export function getCategory(slug: string) {
  return MARKETPLACE_CATEGORIES.find((category) => category.slug === slug);
}

export function getSubcategory(categorySlug: string, subcategorySlug: string) {
  const category = getCategory(categorySlug);
  return category?.subcategories.find((subcategory) => subcategory.slug === subcategorySlug);
}

export function matchesCategory(value: string | null, terms: readonly string[]) {
  const normalized = (value || "").normalize("NFKC").toLocaleLowerCase();
  return terms.some((term) => normalized.includes(term.normalize("NFKC").toLocaleLowerCase()));
}

export function getProductCategory(value: string | null) {
  const normalized = (value || "").normalize("NFKC").trim().toLocaleLowerCase();
  if (!normalized) return undefined;

  const exactCategory = MARKETPLACE_CATEGORIES.find((category) =>
    normalized === category.slug.toLocaleLowerCase() ||
    normalized === category.name.normalize("NFKC").toLocaleLowerCase()
  );
  if (exactCategory) return exactCategory;

  for (const category of MARKETPLACE_CATEGORIES) {
    const exactSubcategory = category.subcategories.find((subcategory) =>
      normalized === subcategory.slug.toLocaleLowerCase() ||
      normalized === subcategory.name.normalize("NFKC").toLocaleLowerCase()
    );
    if (exactSubcategory) return category;
  }

  for (const category of MARKETPLACE_CATEGORIES) {
    if (category.subcategories.some((subcategory) =>
      matchesCategory(value, category.match) && matchesCategory(value, subcategory.match)
    )) return category;
  }

  return MARKETPLACE_CATEGORIES.find((category) => matchesCategory(value, category.match));
}

export function matchesProductCategory(value: string | null, category: (typeof MARKETPLACE_CATEGORIES)[number], categorySlug?: string | null) {
  if (categorySlug) return categorySlug === category.slug;
  return getProductCategory(value)?.slug === category.slug;
}

export function getProductTaxonomy(value: string | null, categorySlug?: string | null, subcategorySlug?: string | null) {
  if (categorySlug) {
    const category = getCategory(categorySlug);
    if (!category) return undefined;
    const subcategory = subcategorySlug ? getSubcategory(categorySlug, subcategorySlug) : undefined;
    return { category, subcategory };
  }
  const normalized = (value || "").normalize("NFKC").trim().toLocaleLowerCase();
  if (!normalized) return undefined;

  for (const category of MARKETPLACE_CATEGORIES) {
    const exactSubcategory = category.subcategories.find((subcategory) =>
      normalized === subcategory.name.normalize("NFKC").toLocaleLowerCase() || normalized === subcategory.slug.toLocaleLowerCase()
    );
    if (exactSubcategory) return { category, subcategory: exactSubcategory };
  }

  for (const category of MARKETPLACE_CATEGORIES) {
    const matchedSubcategory = category.subcategories.find((subcategory) =>
      matchesCategory(value, category.match) && matchesCategory(value, subcategory.match)
    );
    if (matchedSubcategory) return { category, subcategory: matchedSubcategory };
  }

  const category = getProductCategory(value);
  return category ? { category, subcategory: undefined } : undefined;
}

export function matchesSubcategory(
  value: string | null,
  category: (typeof MARKETPLACE_CATEGORIES)[number],
  subcategory: (typeof MARKETPLACE_CATEGORIES)[number]["subcategories"][number],
  categorySlug?: string | null,
  subcategorySlug?: string | null,
) {
  const taxonomy = getProductTaxonomy(value, categorySlug, subcategorySlug);
  return taxonomy?.category.slug === category.slug && taxonomy.subcategory?.slug === subcategory.slug;
}
