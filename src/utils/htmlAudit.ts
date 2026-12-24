import { AuditComment, AuditReport } from "../types";

export function analyzeHtmlDocument(html: string): AuditReport {
  const lines = html.split(/\r?\n/);

  const uncertainComments: AuditComment[] = [];
  const imagePlaceholders: AuditComment[] = [];
  const svgFigures: AuditComment[] = [];

  const uncertainRegex = /<!--\s*UNCERTAIN\s*:?\s*([\s\S]*?)-->/gi;
  const imageRegex = /<!--\s*GANTI\s+dengan\s+file\s+gambar\s+asli([\s\S]*?)-->/gi;
  const placeholderImgRegex = /<img[^>]*src=["']placeholder-[^"']*["'][^>]*>/gi;
  const svgTagRegex = /<svg\b[^>]*>/gi;

  lines.forEach((lineText, idx) => {
    const lineNo = idx + 1;
    let m: RegExpExecArray | null;

    uncertainRegex.lastIndex = 0;
    while ((m = uncertainRegex.exec(lineText)) !== null) {
      uncertainComments.push({
        line: lineNo,
        type: "uncertain",
        text: m[1].trim() || "Bagian tidak terbaca",
      });
    }

    imageRegex.lastIndex = 0;
    while ((m = imageRegex.exec(lineText)) !== null) {
      imagePlaceholders.push({
        line: lineNo,
        type: "image",
        text: m[1].trim() || "Placeholder gambar perlu digambar ulang sebagai SVG",
      });
    }

    placeholderImgRegex.lastIndex = 0;
    while ((m = placeholderImgRegex.exec(lineText)) !== null) {
      const altMatch = m[0].match(/alt=["']([^"']*)["']/i);
      const alreadyTracked = imagePlaceholders.some((p) => Math.abs(p.line - lineNo) <= 2);
      if (!alreadyTracked) {
        imagePlaceholders.push({
          line: lineNo,
          type: "image",
          text: altMatch?.[1]?.trim() || "Gambar placeholder belum digambar ulang",
        });
      }
    }

    svgTagRegex.lastIndex = 0;
    while ((m = svgTagRegex.exec(lineText)) !== null) {
      const labelMatch = m[0].match(/aria-label=["']([^"']*)["']/i);
      svgFigures.push({
        line: lineNo,
        type: "svg",
        text: labelMatch?.[1]?.trim() || "Diagram / ilustrasi vektor SVG",
      });
    }
  });

  // Detect MathJax v3 configuration script in HTML
  const hasMathJaxScript =
    /mathjax@3/i.test(html) && /window\.MathJax\s*=/i.test(html);

  // Strip <script>, <style>, and HTML comments before auditing math delimiters
  const contentOnly = html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  // Also strip <code>/<pre> content separately so we can detect LaTeX inside code tags
  const codeBlocks = contentOnly.match(/<(?:code|pre)[\s\S]*?<\/(?:code|pre)>/gi) || [];
  let latexInCodeCount = 0;
  for (const block of codeBlocks) {
    if (/\\\(|\\\[|\\frac\{|\\sum_|\\int_|\\begin\{align/.test(block)) {
      latexInCodeCount += 1;
    }
  }

  // Strip <svg> blocks before counting prose math delimiters so SVG attributes don't collide
  const proseOnly = contentOnly
    .replace(/<(?:code|pre)[\s\S]*?<\/(?:code|pre)>/gi, "")
    .replace(/<svg[\s\S]*?<\/svg>/gi, "");

  const inlineOpen = (proseOnly.match(/\\\(/g) || []).length;
  const inlineClose = (proseOnly.match(/\\\)/g) || []).length;
  const displayOpen = (proseOnly.match(/\\\[/g) || []).length;
  const displayClose = (proseOnly.match(/\\\]/g) || []).length;

  // Detect accidental $...$ inline/display math patterns (excluding currency like $100)
  const dollarMatches = proseOnly.match(/(?<!\\)\$(?!\s|\d)[^$<>\n]{1,80}(?<!\s)\$(?!\d)/g) || [];
  const strayDollarCount = dollarMatches.length;

  const alignCount = (proseOnly.match(/\\begin\{align\*?\}/g) || []).length;
  const tagCount = (proseOnly.match(/\\tag\{[^}]+\}/g) || []).length;
  const tableCount = (contentOnly.match(/<table\b/gi) || []).length;
  const figureCount = (contentOnly.match(/<figure\b/gi) || []).length;
  const svgCount = svgFigures.length;
  const sectionCount = (contentOnly.match(/<section\b/gi) || []).length;

  const inlineBalanced = inlineOpen === inlineClose;
  const displayBalanced = displayOpen === displayClose;

  const isClean =
    inlineBalanced &&
    displayBalanced &&
    strayDollarCount === 0 &&
    hasMathJaxScript &&
    latexInCodeCount === 0 &&
    imagePlaceholders.length === 0 &&
    uncertainComments.length === 0;

  return {
    inlineOpen,
    inlineClose,
    inlineBalanced,
    displayOpen,
    displayClose,
    displayBalanced,
    strayDollarCount,
    hasMathJaxScript,
    alignCount,
    tagCount,
    tableCount,
    figureCount,
    svgCount,
    sectionCount,
    latexInCodeCount,
    uncertainComments,
    imagePlaceholders,
    svgFigures,
    totalLines: lines.length,
    isClean,
  };
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export function formatDateId(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function downloadTextFile(fileName: string, content: string, mime = "text/html;charset=utf-8") {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
