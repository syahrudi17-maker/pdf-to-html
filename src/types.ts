export type AppView = "converter" | "history" | "rules";

export type StudioLayoutMode = "split" | "preview" | "code" | "pdf";

export type LeftPaneTab = "pdf" | "audit" | "iterate";

export interface UnreadablePage {
  page: number;
  reason: string;
}

export interface ConversionResult {
  status: "ready" | "needs_ocr";
  title: string;
  summary: string;
  pageCount: number;
  unreadablePages: UnreadablePage[];
  html: string;
}

export interface PatchItem {
  id: string;
  createdAt: string;
  feedback: string;
  focusArea: string;
  marker: string;
  targetType: "mathjax" | "section" | "table" | "formula" | "general" | string;
  explanation: string;
  patchHtml: string;
  searchBlock: string;
  replaceBlock: string;
  applied: boolean;
}

export interface AuditComment {
  line: number;
  type: "uncertain" | "image" | "svg";
  text: string;
}

export interface AuditReport {
  inlineOpen: number;
  inlineClose: number;
  inlineBalanced: boolean;
  displayOpen: number;
  displayClose: number;
  displayBalanced: boolean;
  strayDollarCount: number;
  hasMathJaxScript: boolean;
  alignCount: number;
  tagCount: number;
  tableCount: number;
  figureCount: number;
  svgCount: number;
  sectionCount: number;
  latexInCodeCount: number;
  uncertainComments: AuditComment[];
  imagePlaceholders: AuditComment[];
  svgFigures: AuditComment[];
  totalLines: number;
  isClean: boolean;
}

export interface ActiveDocument {
  id: string;
  fileName: string;
  title: string;
  summary: string;
  fileSizeBytes: number;
  pageCount: number;
  convertedAt: string;
  isSample: boolean;
  status: "ready" | "needs_ocr";
  unreadablePages: UnreadablePage[];
  html: string;
  originalHtml: string;
  patches: PatchItem[];
}

export interface HistoryItem {
  id: string;
  fileName: string;
  title: string;
  summary: string;
  fileSizeBytes: number;
  pageCount: number;
  convertedAt: string;
  formulaCount: number;
  uncertainCount: number;
  patchCount: number;
  html: string;
}
