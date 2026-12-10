// Shared scanner for the long-dash ban on page heads (tests/headNoLongDashes.test.ts
// and tests/builtOutput.test.ts). Not a test file itself.

const LONG_DASH = /[\u2013\u2014\u2015]/;
const NAMED: Record<string, string> = { ndash: '\u2013', mdash: '\u2014', horbar: '\u2015' };

function decodeEntities(s: string): string {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, hex: string) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec: string) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&(ndash|mdash|horbar);/gi, (_, name: string) => NAMED[name.toLowerCase()]);
}

// Every <title> text and every <meta ... content="..."> value that carries a
// long dash, raw or as an HTML entity.
export function headLongDashes(html: string): string[] {
  const problems: string[] = [];
  for (const [, text] of html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)) {
    if (LONG_DASH.test(decodeEntities(text))) problems.push(`<title>${text.trim()}</title>`);
  }
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const content = /\bcontent\s*=\s*"([^"]*)"/i.exec(tag)?.[1] ?? /\bcontent\s*=\s*'([^']*)'/i.exec(tag)?.[1];
    if (content !== undefined && LONG_DASH.test(decodeEntities(content))) problems.push(tag);
  }
  return problems;
}

// A long dash in JSON-LD text, raw or as a \\u escape.
export function jsonLongDashes(text: string): string[] {
  const problems: string[] = [];
  for (const m of text.matchAll(/[\u2013\u2014\u2015]|\\u201[345]/gi)) {
    problems.push(JSON.stringify(text.slice(Math.max(0, m.index - 60), m.index + 20)));
  }
  return problems;
}
