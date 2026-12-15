"use client";

import { useState } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { Icon } from "@kryomrag/ui";

function CodeBlock({
  code,
  language,
}: {
  code: string;
  language?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard access can be unavailable in insecure or embedded contexts.
    }
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-border bg-surface-subtle">
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-[10px] uppercase tracking-wider text-subtle">
        <span>{language ?? "code"}</span>
        <button
          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors hover:bg-surface hover:text-foreground"
          onClick={copyCode}
          type="button"
        >
          <Icon name={copied ? "check" : "copy"} size={11} />
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-3 text-[11px] leading-relaxed">
        <code>{code}</code>
      </pre>
    </div>
  );
}

const components: Components = {
  code({ className, children }) {
    const text = String(children).replace(/\n$/, "");
    const language = /language-(\w+)/.exec(className ?? "")?.[1];
    const isBlock = Boolean(language) || text.includes("\n");

    if (!isBlock) {
      return (
        <code className="rounded bg-surface-subtle px-1 py-0.5 font-mono text-[0.9em]">
          {children}
        </code>
      );
    }

    return <CodeBlock code={text} language={language} />;
  },
  pre({ children }) {
    return <>{children}</>;
  },
  table({ children }) {
    return (
      <div className="my-3 overflow-x-auto">
        <table className="min-w-full border-collapse text-xs">{children}</table>
      </div>
    );
  },
  thead({ children }) {
    return (
      <thead className="bg-surface-subtle text-left text-[10px] uppercase tracking-wider text-subtle">
        {children}
      </thead>
    );
  },
  th({ children }) {
    return (
      <th className="border-b border-border px-2.5 py-2 font-semibold">
        {children}
      </th>
    );
  },
  td({ children }) {
    return (
      <td className="border-b border-border px-2.5 py-2 align-top">
        {children}
      </td>
    );
  },
  a({ href, children }) {
    return (
      <a
        className="text-accent underline underline-offset-2"
        href={href}
        rel="noreferrer"
        target="_blank"
      >
        {children}
      </a>
    );
  },
  ul({ children }) {
    return <ul className="my-2 list-disc space-y-1 pl-5">{children}</ul>;
  },
  ol({ children }) {
    return <ol className="my-2 list-decimal space-y-1 pl-5">{children}</ol>;
  },
  blockquote({ children }) {
    return (
      <blockquote className="my-3 border-l-2 border-accent pl-3 text-muted">
        {children}
      </blockquote>
    );
  },
  h2({ children }) {
    return <h2 className="mb-2 mt-4 text-base font-semibold">{children}</h2>;
  },
  h3({ children }) {
    return <h3 className="mb-1.5 mt-3 text-sm font-semibold">{children}</h3>;
  },
  p({ children }) {
    return <p className="my-2 first:mt-0 last:mb-0">{children}</p>;
  },
  hr() {
    return <hr className="my-4 border-border" />;
  },
};

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="text-sm leading-relaxed">
      <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>
        {content}
      </ReactMarkdown>
    </div>
  );
}
