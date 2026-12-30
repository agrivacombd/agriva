/** Convert rich clipboard HTML into safe, loss-minimizing Markdown for the article editor. */
function safeClipboardUrl(raw: string): string | null {
  const value = raw.trim();
  if (value.startsWith("/") && !value.startsWith("//") && !value.includes("\\\\")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}

function inlineMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return node.textContent || "";
  if (!(node instanceof HTMLElement)) return "";
  const tag = node.tagName.toLowerCase();
  const inner = Array.from(node.childNodes).map(inlineMarkdown).join("");
  if (tag === "br") return "\n";
  if (tag === "strong" || tag === "b") return inner ? `**${inner}**` : "";
  if (tag === "em" || tag === "i") return inner ? `*${inner}*` : "";
  if (tag === "code") return inner ? `\`${inner.replace(/\`/g, "")}\`` : "";
  if (tag === "a") {
    const href = safeClipboardUrl(node.getAttribute("href") || "");
    return href && inner.trim() ? `[${inner.trim()}](${href})` : inner;
  }
  if (tag === "img") {
    const src = safeClipboardUrl(node.getAttribute("src") || "");
    const alt = (node.getAttribute("alt") || "Article image").replace(/[\]\\]/g, "").trim();
    return src && src.startsWith("https://") ? `![${alt}](${src})` : "";
  }
  return inner;
}

function blockMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) return (node.textContent || "").trim();
  if (!(node instanceof HTMLElement)) return "";
  const tag = node.tagName.toLowerCase();
  if (tag === "script" || tag === "style" || tag === "meta" || tag === "noscript") return "";
  if (tag === "table") {
    const rows = Array.from(node.querySelectorAll("tr")).map(row =>
      Array.from(row.children).map(cell => inlineMarkdown(cell).replace(/\|/g, "\\\\|").replace(/\s*\n\s*/g, " ").trim())
    ).filter(row => row.length);
    if (!rows.length) return "";
    const width = Math.max(...rows.map(row => row.length));
    const normalized = rows.map(row => Array.from({ length: width }, (_, i) => row[i] || ""));
    const headerIndex = normalized.findIndex((_, i) => Array.from(node.querySelectorAll("tr"))[i]?.querySelector("th"));
    const header = headerIndex >= 0 ? normalized[headerIndex] : normalized[0];
    const body = normalized.filter((_, i) => i !== (headerIndex >= 0 ? headerIndex : 0));
    return [`| ${header.join(" | ")} |`, `| ${header.map(() => "---").join(" | ")} |`, ...body.map(row => `| ${row.join(" | ")} |`)].join("\n");
  }
  if (tag === "ul" || tag === "ol") {
    const items = Array.from(node.children).filter(child => child.tagName.toLowerCase() === "li");
    return items.map((item, index) => {
      const text = Array.from(item.childNodes).map(child => child instanceof HTMLElement && ["ul", "ol"].includes(child.tagName.toLowerCase()) ? "" : inlineMarkdown(child)).join("").trim();
      const prefix = tag === "ol" ? `${index + 1}. ` : "- ";
      const nested = Array.from(item.children).filter(child => ["ul", "ol"].includes(child.tagName.toLowerCase())).map(blockMarkdown).join("\n");
      return [prefix + text, nested].filter(Boolean).join("\n");
    }).join("\n");
  }
  if (tag === "blockquote") return Array.from(node.childNodes).map(blockMarkdown).filter(Boolean).join("\n").split("\n").map(line => `> ${line}`).join("\n");
  if (/^h[1-6]$/.test(tag)) {
    const level = Number(tag.slice(1));
    return `${"#".repeat(Math.min(level, 3))} ${Array.from(node.childNodes).map(inlineMarkdown).join("").trim()}`;
  }
  if (tag === "p" || tag === "div" || tag === "section" || tag === "article" || tag === "figure") {
    return Array.from(node.childNodes).map(child => child instanceof HTMLElement && /^(p|div|h[1-6]|ul|ol|table|blockquote|figure)$/.test(child.tagName.toLowerCase()) ? blockMarkdown(child) : inlineMarkdown(child)).filter(Boolean).join("\n\n");
  }
  if (tag === "hr") return "---";
  return Array.from(node.childNodes).map(inlineMarkdown).join("").trim();
}

export function richClipboardHtmlToMarkdown(html: string): string {
  const parsed = new DOMParser().parseFromString(html, "text/html");
  return Array.from(parsed.body.childNodes).map(blockMarkdown).filter(Boolean).join("\n\n")
    .replace(/[ \t]+\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
