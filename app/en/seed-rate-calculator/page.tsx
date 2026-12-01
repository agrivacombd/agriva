import type { Metadata } from "next";
import StandaloneCalculator from "@/components/tools/StandaloneCalculator";

const faqs = [
  ["Is the seed rate the same for every crop?", "No. Seed rate varies by crop, variety, sowing or transplanting method, spacing, season and seed quality."],
  ["How do I choose a reliable seed rate?", "Use the recommendation for the crop and variety from an official or trusted local agricultural source. Check the package label and germination information."],
  ["Does the result guarantee the exact amount of seed needed?", "No. The result is an estimate based on your inputs. Adjust it only using verified guidance for your crop, variety and planting method."],
];
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://agriva.com.bd").replace(/\/$/, "");
const faqJsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([question, answer]) => ({ "@type": "Question", name: question, acceptedAnswer: { "@type": "Answer", text: answer } })) };
const breadcrumbJsonLd = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "Home", item: siteUrl }, { "@type": "ListItem", position: 2, name: "Agriculture calculators", item: siteUrl + "/en/agriculture-calculators" }, { "@type": "ListItem", position: 3, name: "Seed rate calculator", item: siteUrl + "/en/seed-rate-calculator" }] };

export const metadata: Metadata = {
  title: "Seed Rate Calculator by Field Area",
  description: "Calculate estimated seed requirements for acres, hectares or decimals using the seed rate appropriate for your crop.",
  alternates: { canonical: "/en/seed-rate-calculator", languages: { en: "/en/seed-rate-calculator", "bn-BD": "/seed-rate-calculator", "x-default": "/seed-rate-calculator" } },
  openGraph: { title: "Seed Rate Calculator | AGRIVA", description: "Estimate seed quantities from field area and seed rate.", url: "/en/seed-rate-calculator", type: "website", locale: "en_US" },
  keywords: ["seed rate calculator", "seed quantity calculator", "seed calculator by area"],
};

export default function EnglishSeedRateCalculatorPage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([faqJsonLd, breadcrumbJsonLd]).replace(/</g, "\\u003c") }} />
      <StandaloneCalculator kind="seed" locale="en" />
      <article className="prose prose-green mx-auto mt-10 max-w-4xl px-4 pb-12 sm:px-6">
        <h2>How to estimate seed requirements</h2>
        <p>Choose the crop, enter the field area and use a seed rate recommended for the variety and planting method. Confirm that the land-area unit and seed-rate unit are compatible before interpreting the result.</p>
        <h3>Factors that change seed rate</h3>
        <p>Variety, direct seeding or transplanting, row spacing, germination percentage, seed quality and season can all affect the quantity needed. Do not apply one crop's seed rate to another crop.</p>
        <h3>Plan seed purchases carefully</h3>
        <p>Use certified or trusted seed and check the package label for variety, lot and validity details. Treat the calculated amount as an estimate and confirm the final rate with local agricultural guidance.</p>
        <h2>Seed rate calculator FAQs</h2>
        {faqs.map(([question, answer]) => <section key={question}><h3>{question}</h3><p>{answer}</p></section>)}
      </article>
    </>
  );
}
