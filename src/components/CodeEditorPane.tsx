import { useEffect, useMemo, useRef } from "react";
import { AuditReport } from "../types";

interface CodeEditorPaneProps {
  code: string;
  onChange: (next: string) => void;
  audit: AuditReport;
  focusLineRequest: { line: number; nonce: number } | null;
}

export function CodeEditorPane({
  code,
  onChange,
  audit,
  focusLineRequest,
}: CodeEditorPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);

  const lines = useMemo(() => code.split(/\r?\n/), [code]);

  useEffect(() => {
    if (!focusLineRequest || !textareaRef.current) return;
    const textarea = textareaRef.current;
    const targetLine = Math.max(1, Math.min(lines.length, focusLineRequest.line));

    let charIndex = 0;
    for (let i = 0; i < targetLine - 1; i += 1) {
      charIndex += lines[i].length + 1;
    }
    const endIndex = charIndex + (lines[targetLine - 1]?.length || 0);

    textarea.focus();
    textarea.setSelectionRange(charIndex, endIndex);

    // Scroll approximate line height (21px) cleanly into view
    const lineHeight = 21;
    const targetTop = Math.max(0, (targetLine - 5) * lineHeight);
    textarea.scrollTop = targetTop;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = targetTop;
    }
  }, [focusLineRequest, lines]);

  const handleScroll = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Line number gutter */}
        <div
          ref={gutterRef}
          aria-hidden="true"
          className="w-12 shrink-0 overflow-hidden select-none bg-slate-100/80 border-r border-slate-200 py-4 pr-2.5 text-right font-mono text-[12px] leading-[21px] text-slate-400 tabular-nums"
        >
          {lines.map((_, idx) => {
            const lineNum = idx + 1;
            const isHighlighted = focusLineRequest?.line === lineNum;
            return (
              <div
                key={lineNum}
                className={
                  isHighlighted ? "text-amber-700 font-semibold" : undefined
                }
              >
                {lineNum}
              </div>
            );
          })}
        </div>

        {/* Editable monospace HTML textarea */}
        <textarea
          ref={textareaRef}
          value={code}
          onChange={(e) => onChange(e.target.value)}
          onScroll={handleScroll}
          spellCheck={false}
          aria-label="Editor kode HTML dan LaTeX"
          className="flex-1 min-w-0 h-full resize-none bg-slate-50 py-4 px-4 font-mono text-[12.5px] leading-[21px] text-slate-900 focus:outline-none overflow-auto whitespace-pre"
        />
      </div>

      {/* Concise real validation bar */}
      <div className="px-4 py-2 border-t border-slate-200 bg-white flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{audit.totalLines} baris</span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span
            className={
              audit.inlineBalanced ? "text-emerald-700" : "text-red-700 font-medium"
            }
          >
            \(...\): {audit.inlineOpen}/{audit.inlineClose}
          </span>
          <span aria-hidden="true" className="text-slate-300">
            ·
          </span>
          <span
            className={
              audit.displayBalanced ? "text-emerald-700" : "text-red-700 font-medium"
            }
          >
            \[...\]: {audit.displayOpen}/{audit.displayClose}
          </span>
          {audit.strayDollarCount > 0 && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span className="text-amber-700 font-medium">
                {audit.strayDollarCount} pola $...$
              </span>
            </>
          )}
        </div>
        <span className="font-sans text-slate-500">
          {audit.hasMathJaxScript ? "MathJax v3 aktif" : "MathJax v3 belum terdeteksi"}
        </span>
      </div>
    </div>
  );
}
