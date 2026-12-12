import Link from "next/link";


/**
 * Lightweight, safe markdown for posts and policies written in the admin:
 * "## " / "### " headings, "- " lists, "1. " ordered lists, "> " quotes, **bold**, *italic* and [links](/path).
 * Renders React elements only — never raw HTML.
 */
function inline(text: string, key = "i"): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  const re = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let n = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = `${key}-${n++}`;
    if (m[1]) out.push(<strong key={k} className="font-semibold text-ink">{inline(m[1], k)}</strong>);
    else if (m[2]) out.push(<em key={k}>{inline(m[2], k)}</em>);
    else if (m[3]) {
      const href = m[4];
      const safe = /^(https?:\/\/|\/|mailto:|#)/.test(href);
      if (!safe) out.push(m[3]);
      else if (href.startsWith("/")) out.push(<Link key={k} href={href} className="underline decoration-court-600/40 underline-offset-4 hover:decoration-court-600">{m[3]}</Link>);
      else out.push(<a key={k} href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-court-600/40 underline-offset-4 hover:decoration-court-600">{m[3]}</a>);
    }
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block = { type: "h2" | "h3" | "p" | "quote"; text: string } | { type: "ul" | "ol"; items: string[] };

function parse(src: string): Block[] {
  const blocks: Block[] = [];
  const lines = src.replace(/\r\n/g, "\n").split("\n");
  let para: string[] = [];
  const flush = () => {
    if (para.length) blocks.push({ type: "p", text: para.join(" ") });
    para = [];
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    if (line.startsWith("### ")) { flush(); blocks.push({ type: "h3", text: line.slice(4) }); continue; }
    if (line.startsWith("## ")) { flush(); blocks.push({ type: "h2", text: line.slice(3) }); continue; }
    if (line.startsWith("> ")) { flush(); blocks.push({ type: "quote", text: line.slice(2) }); continue; }
    const ul = /^[-•]\s+(.*)$/.exec(line);
    const ol = /^\d+[.)]\s+(.*)$/.exec(line);
    if (ul || ol) {
      flush();
      const type = ul ? "ul" : "ol";
      const prev = blocks[blocks.length - 1];
      const item = (ul ?? ol)![1];
      if (prev && prev.type === type) prev.items.push(item);
      else blocks.push({ type, items: [item] });
      continue;
    }
    para.push(line);
  }
  flush();
  return blocks;
}

export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div className={`prose-store ${className ?? ""}`}>
      {parse(source).map((b, i) => {
        const k = `b${i}`;
        switch (b.type) {
          case "h2":
            return <h2 key={k}>{inline(b.text, k)}</h2>;
          case "h3":
            return <h3 key={k}>{inline(b.text, k)}</h3>;
          case "quote":
            return <blockquote key={k}>{inline(b.text, k)}</blockquote>;
          case "ul":
          case "ol": {
            const L = b.type;
            return <L key={k}>{b.items.map((it, j) => <li key={j}>{inline(it, `${k}-${j}`)}</li>)}</L>;
          }
          default:
            return <p key={k}>{inline(b.text, k)}</p>;
        }
      })}
    </div>
  );
}

