/**
 * Canonical code-managed registry for existing Photo Frame Maker templates.
 * Frame IDs and category labels are compatibility contracts; do not rename casually.
 */
export type Frame = {
  id: string;
  name: string;
  category: string;
  label: string;
  accent: string;
  tagline: string;
  bnTitle: string;
  group: string;
};

export const FRAMES: readonly Frame[] = [
{ id: "proud-farmer", name: "Proud Farmer", category: "Farmers & Identity", label: "PROUD FARMER", accent: "#F4B400", tagline: "GROWING WITH PRIDE", bnTitle: "আমি গর্বিত, আমি কৃষক", group: "farmer" },
  { id: "agri-identity", name: "My Agriculture Identity", category: "Farmers & Identity", label: "MY AGRICULTURE IDENTITY", accent: "#27AE60", tagline: "AGRICULTURE IS MY IDENTITY", bnTitle: "কৃষিই আমার পরিচয়", group: "farmer" },
  { id: "smart-farmer", name: "Smart Farmer", category: "Farmers & Identity", label: "SMART FARMER", accent: "#F4B400", tagline: "MODERN FARMING, PROSPEROUS BANGLADESH", bnTitle: "আধুনিক কৃষক, সমৃদ্ধ বাংলাদেশ", group: "farmer" },
  { id: "future-farmer", name: "Farmer of the Future", category: "Farmers & Identity", label: "FARMER OF THE FUTURE", accent: "#27AE60", tagline: "TOMORROW STARTS IN OUR FIELDS", bnTitle: "আগামীর কৃষি, আগামীর সম্ভাবনা", group: "farmer" },
  { id: "first-harvest", name: "My First Harvest", category: "Harvest & Achievement", label: "MY FIRST HARVEST", accent: "#F4B400", tagline: "THE FRUIT OF MY HARD WORK", bnTitle: "আমার পরিশ্রমের ফসল", group: "harvest" },
  { id: "harvest-story", name: "My Harvest Story", category: "Harvest & Achievement", label: "MY HARVEST STORY", accent: "#27AE60", tagline: "MY LAND, MY ACHIEVEMENT", bnTitle: "আমার জমি, আমার অর্জন", group: "harvest" },
  { id: "proud-harvest", name: "Proud Harvest", category: "Harvest & Achievement", label: "PROUD HARVEST", accent: "#F4B400", tagline: "A FARMER'S SMILE, A NATION'S PRIDE", bnTitle: "ফসলের হাসি, কৃষকের গর্ব", group: "harvest" },
  { id: "plant-lover", name: "Plant Lover", category: "Gardening & Nature", label: "PLANT LOVER", accent: "#27AE60", tagline: "MY LOVE, MY LITTLE GREEN WORLD", bnTitle: "গাছ আমার ভালোবাসা", group: "garden" },
  { id: "green-garden", name: "My Green Garden", category: "Gardening & Nature", label: "MY GREEN GARDEN", accent: "#27AE60", tagline: "A GREENER WAY OF LIFE", bnTitle: "সবুজে সাজাই জীবন", group: "garden" },
  { id: "rooftop-garden", name: "My Rooftop Garden", category: "Gardening & Nature", label: "ROOFTOP GARDEN", accent: "#F4B400", tagline: "GREEN TOUCH ABOVE THE CITY", bnTitle: "ছাদবাগানে সবুজের ছোঁয়া", group: "garden" },
  { id: "nature-lover", name: "Nature Lover", category: "Gardening & Nature", label: "NATURE LOVER", accent: "#27AE60", tagline: "CONNECTED TO NATURE", bnTitle: "প্রকৃতির সঙ্গে আমার বন্ধন", group: "garden" },
  { id: "agri-entrepreneur", name: "Agri Entrepreneur", category: "Business & Entrepreneurship", label: "AGRI ENTREPRENEUR", accent: "#F4B400", tagline: "GROWING IDEAS INTO IMPACT", bnTitle: "কৃষিই আমার উদ্যোগ", group: "business" },
  { id: "agri-business", name: "My Agriculture Business", category: "Business & Entrepreneurship", label: "MY AGRICULTURE BUSINESS", accent: "#27AE60", tagline: "BUILDING TOMORROW THROUGH AGRICULTURE", bnTitle: "কৃষিতে গড়ি ভবিষ্যৎ", group: "business" },
  { id: "nursery-owner", name: "Nursery Owner", category: "Business & Entrepreneurship", label: "NURSERY OWNER", accent: "#F4B400", tagline: "GROWING AND SHARING GREEN DREAMS", bnTitle: "সবুজের স্বপ্ন বিক্রি করি", group: "business" },
  { id: "future-agriculturist", name: "Future Agriculturist", category: "Education & Innovation", label: "FUTURE AGRICULTURIST", accent: "#27AE60", tagline: "LEARNING TODAY, LEADING TOMORROW", bnTitle: "আমি আগামীর কৃষিবিদ", group: "education" },
  { id: "agri-student", name: "Agriculture Student", category: "Education & Innovation", label: "AGRICULTURE STUDENT", accent: "#F4B400", tagline: "LEARN • DISCOVER • GROW", bnTitle: "শিখছি, জানছি, এগিয়ে যাচ্ছি", group: "education" },
  { id: "agri-creator", name: "Agri Creator", category: "Education & Innovation", label: "AGRI CREATOR", accent: "#27AE60", tagline: "SHARING STORIES THAT GROW", bnTitle: "কৃষির গল্প ছড়িয়ে দিই", group: "education" },
  { id: "smart-agriculture", name: "Smart Agriculture", category: "Education & Innovation", label: "SMART AGRICULTURE", accent: "#F4B400", tagline: "INNOVATION ROOTED IN THE FIELD", bnTitle: "প্রযুক্তির ছোঁয়ায় আধুনিক কৃষি", group: "education" },
];

export const FRAME_CATEGORIES = ["All Frames", ...Array.from(new Set(FRAMES.map((frame) => frame.category)))];

export function getFrameById(id: string | null | undefined): Frame | undefined {
  return id ? FRAMES.find((frame) => frame.id === id) : undefined;
}
