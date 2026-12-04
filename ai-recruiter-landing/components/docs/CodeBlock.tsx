"use client";

import React, { useState } from "react";
import { CheckIcon, CopyIcon } from "@/components/PhosphorIcons";

interface CodeBlockProps {
  code: string;
  language?: string;
  filename?: string;
}

export function CodeBlock({ code, language, filename }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard write may be unavailable in restricted contexts
    }
  };

  const label = filename || language || "snippet";

  return (
    <div className="rounded-xl border border-border bg-card overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-4 py-2 border-b border-border bg-muted/50">
        <span className="font-mono caption-4 text-muted-foreground truncate">{label}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied code to clipboard" : "Copy code to clipboard"}
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 caption-4 text-muted-foreground hover:text-foreground hover:bg-background border border-transparent hover:border-border motion-weighted transition-colors duration-200 cursor-pointer"
        >
          {copied ? (
            <>
              <CheckIcon className="w-3.5 h-3.5 text-primary" />
              <span className="text-primary">Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="w-3.5 h-3.5" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono text-foreground">
        <code>{code}</code>
      </pre>
    </div>
  );
}
