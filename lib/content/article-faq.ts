export type VisibleFaq = { question: string; answer: string };

/**
 * Extract only the FAQ section that is rendered from the same Markdown body.
 * JSON-LD is therefore derived from visible copy, never from hidden CMS metadata.
 */
export function extractVisibleFaqFromMarkdown(markdown: string): VisibleFaq[] {
  const source = String(markdown || "").replace(/\r\n?/g, "\n");
  const headings = [...source.matchAll(/^##\s+(.+)\s*$/gm)];
  const faqHeading = headings.find((heading) =>
    /^(?:faq|সাধারণ প্রশ্ন|সাধারণ জিজ্ঞাসা|প্রশ্নোত্তর)(?:\s|$)/i.test(heading[1].trim()),
  );
  if (!faqHeading || faqHeading.index === undefined) return [];

  const sectionStart = faqHeading.index + faqHeading[0].length;
  const nextHeading = headings.find((heading) => (heading.index ?? -1) > faqHeading.index!);
  const section = source.slice(sectionStart, nextHeading?.index ?? source.length);
  const questionHeadings = [...section.matchAll(/^###\s+(.+?)\s*$/gm)];

  return questionHeadings.flatMap((questionHeading, index) => {
    const question = cleanText(questionHeading[1]);
    const answerStart = (questionHeading.index ?? 0) + questionHeading[0].length;
    const nextQuestion = questionHeadings[index + 1];
    const answerEnd = nextQuestion?.index ?? section.length;
    const answer = cleanText(section.slice(answerStart, answerEnd));
    return question && answer ? [{ question, answer }] : [];
  });
}

function cleanText(value: string): string {
  return value
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/<[^>]*>/g, " ")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~`>#]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Return only HTTPS links inside the visible article's dedicated references section.
 * These URLs are rendered in the Markdown body and may safely back Article.citation.
 */
export function extractVisibleSourcesFromMarkdown(markdown: string): string[] {
  const source = String(markdown || "").replace(/\r\n?/g, "\n");
  const headings = [...source.matchAll(/^##\s+(.+)\s*$/gm)];
  const sourceHeading = headings.find((heading) =>
    /^(?:তথ্যসূত্র|উৎস|রেফারেন্স|references|sources)(?:\s|$)/i.test(heading[1].trim()),
  );
  if (!sourceHeading || sourceHeading.index === undefined) return [];
  const sectionStart = sourceHeading.index + sourceHeading[0].length;
  const nextHeading = headings.find((heading) => (heading.index ?? -1) > sourceHeading.index!);
  const section = source.slice(sectionStart, nextHeading?.index ?? source.length);
  const urls = [...section.matchAll(/\[[^\]]+\]\((https:\/\/[^)\s]+)\)/gi)]
    .map((match) => match[1].replace(/[.,;]+$/, ""));
  return [...new Set(urls)];
}
