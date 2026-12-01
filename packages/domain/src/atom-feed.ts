export type AtomEntry = {
  id: string;
  title: string;
  summary: string;
  published: string;
  updated: string;
  url: string;
};

const xml = (value: string) =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");

export function atomFeed(input: {
  id: string;
  title: string;
  updated: string;
  selfUrl: string;
  siteUrl: string;
  entries: readonly AtomEntry[];
}): string {
  const entries = input.entries
    .map(
      (entry) =>
        `<entry><id>${xml(entry.id)}</id><title>${xml(entry.title)}</title><updated>${xml(entry.updated)}</updated><published>${xml(entry.published)}</published><link rel="alternate" href="${xml(entry.url)}"/><summary>${xml(entry.summary)}</summary></entry>`,
    )
    .join("");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom"><id>${xml(input.id)}</id><title>${xml(input.title)}</title><updated>${xml(input.updated)}</updated><link rel="self" type="application/atom+xml" href="${xml(input.selfUrl)}"/><link rel="alternate" type="text/html" href="${xml(input.siteUrl)}"/>${entries}</feed>\n`;
}
