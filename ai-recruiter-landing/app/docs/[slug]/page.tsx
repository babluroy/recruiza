import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocsShell } from "@/components/docs/DocsShell";
import { DOC_PAGES, getDocBySlug } from "@/lib/docsData";

export async function generateStaticParams() {
  return DOC_PAGES.map((doc) => ({
    slug: doc.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = getDocBySlug(slug);

  if (!doc) {
    return {
      title: "Documentation Not Found | RecruitAI",
    };
  }

  return {
    title: `${doc.title} | Docs | RecruitAI`,
    description: doc.summary,
  };
}

export default async function DocDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = getDocBySlug(slug);

  if (!doc) {
    notFound();
  }

  return <DocsShell doc={doc} />;
}
