import React from "react";
import type { Metadata } from "next";
import { DocsShell } from "@/components/docs/DocsShell";
import { DOC_PAGES } from "@/lib/docsData";

const defaultDoc = DOC_PAGES[0];

export const metadata: Metadata = {
  title: `${defaultDoc.title} | Docs | RecruitAI`,
  description: defaultDoc.summary,
};

export default function DocsIndexPage() {
  return <DocsShell doc={defaultDoc} />;
}
