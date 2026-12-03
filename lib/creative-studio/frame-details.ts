export type FrameDetail = {
  slug: string;
  frameId: string;
  name: string;
  category: string;
  title: string;
  description: string;
  h1: string;
  banglaTitle: string;
  summary: string;
  audience: string;
  useCases: string[];
  designTheme: string;
  faqs: { question: string; answer: string }[];
};

export const FRAME_DETAILS: FrameDetail[] = [
  {
    slug: "proud-farmer-frame", frameId: "proud-farmer", name: "Proud Farmer", category: "Farmers & Identity",
    title: "Proud Farmer Photo Frame Maker | AGRIVA",
    description: "নিজের ছবি দিয়ে Proud Farmer Photo Frame তৈরি করুন। কৃষক পরিচয়, পরিশ্রম ও কৃষির প্রতি গর্ব প্রকাশ করে AGRIVA-তে ছবি সাজিয়ে ডাউনলোড করুন।",
    h1: "Proud Farmer Photo Frame – আমি গর্বিত, আমি কৃষক",
    banglaTitle: "আমি গর্বিত, আমি কৃষক",
    summary: "Proud Farmer হলো কৃষক পরিচয় ও কৃষির প্রতি গর্ব প্রকাশের জন্য AGRIVA Creative Studio-র একটি কৃষিভিত্তিক photo frame design।",
    audience: "কৃষক, কৃষি পরিবার, কৃষি কমিউনিটি এবং কৃষির সঙ্গে যুক্ত ব্যক্তিরা",
    useCases: ["কৃষক পরিচয়ের প্রোফাইল ছবি", "নিজের খেত বা কৃষিকাজের মুহূর্ত শেয়ার", "কৃষি দিবস বা ব্যক্তিগত কৃষি অর্জনের পোস্ট"],
    designTheme: "সবুজ ও সোনালি রঙ, কৃষিভিত্তিক শিরোনাম এবং AGRIVA ব্র্যান্ডিং",
    faqs: [
      { question: "Proud Farmer Photo Frame কী?", answer: "এটি কৃষক পরিচয় ও কৃষির প্রতি গর্ব প্রকাশের জন্য একটি ছবি-সাজানোর ডিজাইন। নিজের ছবি যোগ করে ব্যক্তিগত প্রোফাইল বা সামাজিক পোস্টে ব্যবহার করতে পারেন।" },
      { question: "কীভাবে অনলাইনে Proud Farmer frame তৈরি করব?", answer: "Create This Photo Frame চাপুন, নিজের JPG, PNG বা WEBP ছবি আপলোড করুন, প্রিভিউতে crop ও অবস্থান ঠিক করুন এবং PNG বা JPG ডাউনলোড করুন।" },
      { question: "ফ্রেমে নিজের নাম যোগ করা যাবে?", answer: "হ্যাঁ। নাম, জেলা, উপজেলা, পরিচয় এবং ছোট বার্তা ঐচ্ছিকভাবে যোগ করা যায়।" },
      { question: "এটি কি কৃষক পরিচয়পত্র বা সরকারি সনদ?", answer: "না। এটি কেবল creative photo frame; কোনো সরকারি পরিচয়পত্র, লাইসেন্স বা পেশাগত সনদ নয়।" },
    ],
  },
  {
    slug: "my-first-harvest-frame", frameId: "first-harvest", name: "My First Harvest", category: "Harvest & Achievement",
    title: "My First Harvest Photo Frame | AGRIVA",
    description: "প্রথম ফসলের স্মরণীয় ছবি দিয়ে My First Harvest Photo Frame তৈরি করুন। নিজের harvest story সাজিয়ে AGRIVA থেকে ডাউনলোড ও শেয়ার করুন।",
    h1: "My First Harvest Photo Frame – আমার পরিশ্রমের ফসল",
    banglaTitle: "আমার পরিশ্রমের ফসল",
    summary: "My First Harvest হলো প্রথম ফসল বা প্রথম সফল মৌসুমের স্মৃতি তুলে ধরার জন্য একটি harvest photo frame design।",
    audience: "নতুন ও অভিজ্ঞ কৃষক, কৃষি পরিবার এবং ফসল উৎপাদনে যুক্ত ব্যক্তিরা",
    useCases: ["প্রথম ফসল ঘরে তোলার স্মৃতি", "মৌসুমের ফলন ও অর্জন শেয়ার", "নিজের খেত ও ফসলের ছবি সংরক্ষণ"],
    designTheme: "ফসল ও harvest-অনুপ্রাণিত সোনালি accent, বাংলা শিরোনাম এবং AGRIVA ব্র্যান্ডিং",
    faqs: [
      { question: "My First Harvest frame কার জন্য?", answer: "যারা প্রথম ফসল, নতুন মৌসুম বা কৃষিকাজের কোনো স্মরণীয় অর্জন ছবিতে তুলে ধরতে চান তাদের জন্য।" },
      { question: "ধান ছাড়া অন্য ফসলের ছবি ব্যবহার করা যাবে?", answer: "হ্যাঁ। নিজের তোলা ধান, সবজি, ফল বা অন্য ফসলের ছবি ব্যবহার করতে পারবেন।" },
      { question: "ছবি কি AGRIVA-র সার্ভারে আপলোড হয়?", answer: "এডিটর ছবিটি আপনার ব্রাউজারেই প্রসেস করে। আপনি নিজে কোথাও শেয়ার বা জমা না দিলে এটি প্রকাশিত হয় না।" },
    ],
  },
  {
    slug: "plant-lover-frame", frameId: "plant-lover", name: "Plant Lover", category: "Gardening & Nature",
    title: "Plant Lover Photo Frame Maker | AGRIVA",
    description: "নিজের প্রিয় গাছ, চারা বা বাগানের ছবি দিয়ে Plant Lover Photo Frame তৈরি করুন। AGRIVA-তে সবুজ ভালোবাসার পরিচয় সাজিয়ে ডাউনলোড করুন।",
    h1: "Plant Lover Photo Frame – গাছ আমার ভালোবাসা",
    banglaTitle: "গাছ আমার ভালোবাসা",
    summary: "Plant Lover হলো গাছ, চারা ও বাগানের প্রতি ভালোবাসা প্রকাশের জন্য AGRIVA Creative Studio-র একটি photo frame design।",
    audience: "গাছপ্রেমী, বাগানপ্রেমী, ছাদবাগানকারী ও নার্সারি কমিউনিটি",
    useCases: ["Plant lover profile picture", "প্রিয় গাছ বা চারার ছবি শেয়ার", "বাগান পরিচর্যার অগ্রগতি তুলে ধরা"],
    designTheme: "সবুজ accent, প্রকৃতি-অনুপ্রাণিত শিরোনাম এবং AGRIVA ব্র্যান্ডিং",
    faqs: [
      { question: "Plant Lover Photo Frame কী?", answer: "এটি গাছ ও বাগানের প্রতি ভালোবাসা প্রকাশের একটি ছবি-সাজানোর ডিজাইন। নিজের ছবি বা গাছের ছবি দিয়ে সাজাতে পারবেন।" },
      { question: "নিজের বাগানের ছবি ব্যবহার করতে পারব?", answer: "হ্যাঁ। নিজের তোলা গাছ, ফুল, ফল, সবজি বা বাগানের JPG, PNG অথবা WEBP ছবি ব্যবহার করুন।" },
      { question: "ফ্রেমটি কি PNG হিসেবে ডাউনলোড করা যায়?", answer: "হ্যাঁ। এডিটরে PNG বা JPG আউটপুট বেছে ডাউনলোড করা যায়।" },
    ],
  },
  {
    slug: "my-green-garden-frame", frameId: "green-garden", name: "My Green Garden", category: "Gardening & Nature",
    title: "My Green Garden Photo Frame | AGRIVA",
    description: "নিজের বাড়ির বাগান, ফুল ও সবজি গাছের ছবি দিয়ে My Green Garden Photo Frame তৈরি করুন। AGRIVA-তে নিজের সবুজ জগতের ছবি সাজান।",
    h1: "My Green Garden Photo Frame – সবুজে সাজাই জীবন",
    banglaTitle: "সবুজে সাজাই জীবন",
    summary: "My Green Garden হলো বাড়ির বাগান ও সবুজ পরিবেশের ছবি সাজানোর জন্য একটি gardening photo frame design।",
    audience: "বাড়ির বাগানপ্রেমী, ছাদবাগানকারী ও প্রকৃতিপ্রেমী",
    useCases: ["বাড়ির বাগানের ছবি", "গাছের পরিচর্যা ও বেড়ে ওঠার গল্প", "সবজি ও ফুলের বাগান শেয়ার"],
    designTheme: "সবুজ রঙের accent, বাগান-অনুপ্রাণিত বাংলা শিরোনাম ও AGRIVA ব্র্যান্ডিং",
    faqs: [
      { question: "My Green Garden frame-এ কী ছবি মানাবে?", answer: "বাড়ির বাগান, ছাদবাগান, ফুল, ফল, সবজি বা গাছের পরিচর্যার ছবি ব্যবহার করতে পারেন।" },
      { question: "বাগানের ছবি কি পাবলিক গ্যালারিতে যাবে?", answer: "না। এডিটর আপনার ব্রাউজারে ছবি প্রসেস করে; নিজে শেয়ার না করলে তা প্রকাশিত হয় না।" },
    ],
  },
];
