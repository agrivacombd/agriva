import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import ts from "typescript";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const layout = read("app/learn/plant-disease/layout.tsx");
const page = read("app/learn/plant-disease/page.tsx");

assert.match(layout, /alternates:\{canonical:"\/learn\/plant-disease"\}/);
assert.match(layout, /"@type":"WebPage"/);
assert.match(layout, /"@type":"BreadcrumbList"/);
assert.match(layout, /"@id":pageUrl\+"#webpage"/);
assert.match(layout, /"@id":siteUrl\+"\/#website"/);
assert.match(layout, /"@id":pageUrl\+"#breadcrumb"/);
assert.match(layout, /"inLanguage":"bn-BD"/);
assert.ok(layout.includes(".replace(/</g"), "JSON-LD must escape less-than characters");
assert.ok(layout.includes("u003c"), "Escaped JSON-LD payload must contain the safe less-than escape");
assert.match(page, /গবেষণা ও নির্ভরযোগ্য সূত্র/);
for (const url of [
  "https://www.bamis.gov.bd/",
  "https://www.cimmyt.org/",
  "https://gd.eppo.int/",
  "https://brri.gov.bd/",
  "https://www.cabi.org/",
  "https://www.fao.org/",
  "https://plantwiseplustoolkit.org/",
  "https://ais.gov.bd/",
]) assert.ok(page.includes(url), "Visible reference domain missing: " + url);
assert.match(page, /শুধু লক্ষণ দেখে নিশ্চিত রোগ নির্ণয়/);
assert.ok(page.includes("Pyricularia oryzae Triticum lineage"), "Wheat blast should use current EPPO lineage name");
assert.ok(page.includes("Magnaporthe oryzae pathotype Triticum"), "Wheat blast should preserve the legacy synonym for discoverability");
assert.ok(page.includes("https://www.eppo.int/ACTIVITIES/plant_quarantine/alert_list_fungi/p_oryzae_triticum"), "Current wheat blast taxonomy source must be visible");
assert.ok(page.includes("https://gd.eppo.int/taxon/XANTTO/datasheet"), "Rice bacterial leaf streak differential source must be visible");
assert.ok(page.includes("Xanthomonas oryzae pv. oryzicola"), "Rice bacterial leaf blight differential must name bacterial leaf streak");
assert.ok(page.includes("বাংলাদেশের বেগুনে R. pseudosolanacearum"), "Brinjal bacterial wilt should include the Bangladesh-specific pathogen record");
assert.ok(page.includes("https://gd.eppo.int/taxon/RALSPS/distribution/BD"), "Bangladesh eggplant bacterial wilt evidence must be visibly sourced");
assert.ok(page.includes("Potyvirus papayanuli"), "Papaya ringspot virus should include the EPPO species name");
assert.ok(page.includes("https://gd.eppo.int/taxon/PRSV00"), "Papaya ringspot virus taxonomy must be visibly sourced");
assert.ok(page.includes("Pyricularia oryzae (সমার্থক নাম Magnaporthe oryzae)"), "Rice blast should use the EPPO preferred name and preserve the synonym");
assert.ok(page.includes("https://gd.eppo.int/taxon/PYRIOR"), "Rice blast taxonomy source must be visible");
assert.ok(page.includes("https://gd.eppo.int/taxon/PHYTIN"), "Late blight pathogen source must be visible");
assert.ok(page.includes("https://gd.eppo.int/taxon/ALTESO"), "Early blight pathogen source must be visible");
assert.ok(page.includes("Colletotrichum gloeosporioides species complex (প্রজাতি নিশ্চিত করতে পরীক্ষাগারভিত্তিক শনাক্তকরণ প্রয়োজন)"), "Mango anthracnose should avoid overclaiming a single species identification");
assert.ok(page.includes("https://www.banglajol.info/index.php/JARD/article/view/4430/3646"), "Bangladesh mango anthracnose integrated management research must be cited");
assert.ok(page.includes("https://doi.org/10.1111/ppa.12850"), "Chilli anthracnose multi-species research must be cited");
assert.ok(page.includes("https://bsppjournals.onlinelibrary.wiley.com/doi/10.1111/ppa.13682"), "Mango anthracnose species-identification research must be cited");
assert.ok(page.includes("Fusarium oxysporum f. sp. cubense (Foc; TR4 হলো একটি নির্দিষ্ট lineage/race; F. odoratissimum নামটি প্রস্তাবিত হলেও শ্রেণিবিন্যাসে মতভেদ আছে)"), "Banana Panama disease must explain the debated Foc TR4 taxonomy");
assert.ok(page.includes("https://efsa.onlinelibrary.wiley.com/doi/10.2903/j.efsa.2022.7092"), "Foc TR4 taxonomy debate must cite EFSA");
assert.ok(page.includes("Xanthomonas citri pv. citri (পুরোনো সাহিত্যে X. citri subsp. citri / X. axonopodis pv. citri নামও ব্যবহৃত)"), "Citrus canker must use current EPPO preferred pathogen name and historical synonyms");
assert.ok(page.includes("https://gd.eppo.int/taxon/XANTCI/datasheet"), "Citrus canker pathogen must cite EPPO");
assert.ok(page.includes("EPPO preferred name: Potyvirus papayanuli"), "Papaya ringspot virus must expose the EPPO preferred species name");
assert.ok(page.includes("https://gd.eppo.int/taxon/PRSV00"), "Papaya ringspot virus taxonomy must cite EPPO");
assert.ok(page.includes("TR4-এর নিরাময়মূলক কার্যকর চিকিৎসা নেই"), "Banana Fusarium wilt guidance must not imply a curative treatment");
assert.ok(page.includes("জুতা, যন্ত্র ও যানবাহনে লেগে থাকা মাটি পরিষ্কার করুন"), "Banana Fusarium wilt guidance must cover soil-borne biosecurity");
assert.ok(page.includes("এফিড কয়েক সেকেন্ডের মধ্যেই ভাইরাস গ্রহণ ও ছড়াতে পারে"), "Papaya ringspot guidance must explain rapid non-persistent aphid transmission");
assert.ok(page.includes("এফিডনাশক স্প্রেকে একমাত্র প্রতিরোধ ভাববেন না"), "Papaya ringspot guidance must not overstate insecticide vector control");
assert.ok(page.includes("পাতা ভেজা অবস্থায় বাগানে কাজ ও ছাঁটাই এড়িয়ে চলুন"), "Citrus canker guidance must reduce wet-foliage handling and spread");
assert.ok(page.includes("বাংলাদেশ কৃষি সম্প্রসারণ অধিদপ্তর — Plant Quarantine ও Citrus canker ব্যবস্থাপনা নির্দেশনা"), "Citrus canker guidance must cite Bangladesh DAE");
assert.ok(page.includes("https://www.fao.org/world-banana-forum/fusariumtr4/tr4-global-network/actions/en/"), "Banana biosecurity guidance must cite FAO");
assert.ok(page.includes("https://www.apsnet.org/edcenter/pdlessons/Pages/PapayaRingspotvirus.aspx"), "Papaya virus transmission guidance must cite APS");
assert.ok(page.includes("ধানের ব্লাস্টের দাগ সাধারণত লম্বাটে, দুই প্রান্ত সূচালো"), "Rice blast differential must distinguish spindle-shaped lesions from brown spot");
assert.ok(page.includes("বাদামি দাগ বেশি গোল/ডিম্বাকার এবং হলদে বলয়যুক্ত"), "Rice brown spot differential must describe round lesions and yellow halo");
assert.ok(page.includes("আর্লি ব্লাইটে পুরোনো পাতায় লক্ষ্যচক্রের মতো সমকেন্দ্রিক বলয়"), "Tomato early blight differential must identify concentric target-like rings");
assert.ok(page.includes("লেট ব্লাইটে দাগ সাধারণত পানিভেজা ও দ্রুত ছড়ায়"), "Tomato late blight differential must describe water-soaked spreading lesions");
assert.ok(page.includes("TR4 নিশ্চিত করতে পরীক্ষাগারভিত্তিক পরীক্ষা প্রয়োজন"), "Banana TR4 field symptoms must not be treated as definitive diagnosis");
assert.ok(page.includes("c.cropBn===crop"), "Symptom shortlist must respect the selected crop filter");
assert.ok(page.includes("চোখের মতো সূচালো ধূসর দাগ")&&page.includes("গোল/ডিম্বাকার বাদামি দাগ ও হলুদ বলয়"), "Symptom picker must separate rice blast and brown spot descriptions");
assert.ok(page.includes("https://www.knowledgebank.irri.org/training/fact-sheets/pest-management/diseases/item/blast-leaf-collar"), "Rice blast differential must cite IRRI Rice Knowledge Bank");
assert.ok(page.includes("সাধারণ প্রশ্ন: ফসলের রোগ চেনা ও নিরাপদ পরামর্শ"), "Plant disease learning page must expose a visible safety FAQ");
assert.ok(page.includes("শুধু পাতার ছবি দেখে কি রোগ নিশ্চিত করা যায়?"), "Visible FAQ must explain image-only diagnosis limits");
assert.ok(page.includes("রোগ না জেনে বালাইনাশক স্প্রে করা কি ঠিক?"), "Visible FAQ must discourage pesticide use without diagnosis");
assert.ok(page.includes("কখন দ্রুত কৃষি কর্মকর্তার সাহায্য নেব?"), "Visible FAQ must explain escalation to agriculture officers");
assert.match(page, /role="group" aria-labelledby="plant-disease-quiz-question"/, "Quiz choices must be announced as a labelled group");
assert.match(page, /aria-pressed=\{quizAnswer===i\}/, "Quiz answer selection must expose its pressed state");
assert.match(page, /role="status" aria-live="polite" aria-atomic="true"/, "Quiz feedback and final score must be announced to assistive technology");
assert.match(page, /focus-visible:ring-2 focus-visible:ring-sky-700/, "Quiz controls must have a visible keyboard focus indicator");
assert.match(page, /min-h-11 rounded-xl border p-3 text-left/, "Quiz answer targets must be comfortably tappable on mobile");
assert.match(page, /setQuizIndex\(0\);setQuizAnswer\(null\);setQuizScore\(0\);setQuizDone\(false\)/, "Quiz restart must reset index, answer, score and completion state");
assert.match(page, /setQuizScore\(s=>s\+1\)/, "Quiz must increment score only on a correct answer");
assert.match(page, /disabled=\{quizAnswer!==null\}/, "Quiz must prevent multiple answers to one question");
assert.doesNotMatch(page, /"@type"\s*:\s*"FAQPage"/, "Do not add FAQ schema to chase retired Google FAQ rich results");

assert.doesNotMatch(layout, /"@type":"FAQPage"/, "Do not add FAQ schema without visible FAQ content");

const result = ts.transpileModule(layout, {
  fileName: "layout.tsx",
  compilerOptions: { jsx: ts.JsxEmit.Preserve, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
  reportDiagnostics: true,
});
assert.equal(result.diagnostics?.length || 0, 0, "Plant disease layout must parse in TypeScript");
console.log("Plant disease learning WebPage, breadcrumb, source visibility and safety checks passed.");
