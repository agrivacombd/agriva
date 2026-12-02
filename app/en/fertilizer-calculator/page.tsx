import type { Metadata } from "next";
import StandaloneCalculator from "@/components/tools/StandaloneCalculator";

const faqs = [
  ["Can I use the same fertilizer rate for every crop?", "No. Fertilizer requirements depend on the crop, variety, growth stage, soil test, previous applications and local recommendations."],
  ["Should I use a soil test before calculating fertilizer?", "A soil test is recommended where available. Use its nutrient recommendations and confirm the rate with local agricultural guidance."],
  ["Does this calculator provide an official fertilizer recommendation?", "No. It estimates quantity from the rate you enter. It does not diagnose soil or replace an official crop-specific recommendation."],
];
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };
const breadcrumbJsonLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: siteUrl }, { "@type": "ListItem", position: 2, name: "Agriculture calculators", item: siteUrl + "/en/agriculture-calculators" }, { "@type": "ListItem", position: 3, name: "Fertilizer rate calculator", item: siteUrl + "/en/fertilizer-calculator" }] };

export const metadata: Metadata = {
  title: "Fertilizer Rate Calculator by Land Area",
  description: "Estimate fertilizer quantity for acres, hectares or decimals using your field area and locally recommended application rate.",
  alternates: { canonical: "/en/fertilizer-calculator", languages: { en: "/en/fertilizer-calculator", "bn-BD": "/fertilizer-calculator", "x-default": "/fertilizer-calculator" } },
  openGraph: { title: "Fertilizer Rate Calculator | AGRIVA", description: "Estimate fertilizer requirements from field area and application rate.", url: "/en/fertilizer-calculator", type: "website", locale: "en_US" },
  keywords: ["fertilizer calculator", "fertilizer rate per acre", "fertilizer quantity by area"],
};

export default function EnglishFertilizerCalculatorPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([faqJsonLd, breadcrumbJsonLd]).replace(/</g, "\\u003c") }} />
      <StandaloneCalculator kind="fertilizer" locale="en" />
      <article className="prose prose-green mx-auto mt-10 max-w-4xl px-4 pb-12 sm:px-6">
        <h2>How to estimate fertilizer quantity</h2>
        <p>Enter the field area and a crop-appropriate application rate from a soil test or trusted local recommendation. Check that the area unit and rate unit match before using the estimate to plan purchases.</p>
        <h3>Why crop and soil information matter</h3>
        <p>Fertilizer needs vary with crop, variety, growth stage, soil fertility and previous applications. A general rate should not be treated as a universal recommendation for every field.</p>
        <h3>Before applying fertilizer</h3>
        <p>Use soil-test results where available, follow locally approved crop guidance and read the product label. This calculator supports planning; it does not replace advice from a qualified agricultural professional.</p>
        <h2>Fertilizer calculator FAQs</h2>
        {faqs.map(([question, answer]) => <section key={question}><h3>{question}</h3><p>{answer}</p></section>)}
      </article>
    </>
  );
}
