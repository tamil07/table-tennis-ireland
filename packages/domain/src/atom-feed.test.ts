import { DOMParser } from "@xmldom/xmldom";
import { describe, expect, it } from "vitest";
import { atomFeed } from "./atom-feed";

describe("Atom feed", () => {
  it("is well-formed RFC 4287 XML and escapes feed content", () => {
    const output = atomFeed({
      id: "tag:ttclubs.ie,2026:leeside",
      title: "Leeside & friends",
      updated: "2026-11-30T12:00:00.000Z",
      selfUrl: "https://example.ie/feed?format=atom&club=1",
      siteUrl: "https://example.ie/",
      entries: [
        {
          id: "tag:ttclubs.ie,2026:leeside:news",
          title: `Draws < results & "news"`,
          summary: "Five > four & safe",
          published: "2026-11-29T10:00:00.000Z",
          updated: "2026-11-30T12:00:00.000Z",
          url: "https://example.ie/#published-news?x=1&y=2",
        },
      ],
    });
    const errors: string[] = [];
    const document = new DOMParser({
      errorHandler: {
        error: (message) => errors.push(String(message)),
        fatalError: (message) => errors.push(String(message)),
      },
    }).parseFromString(output, "application/xml");

    expect(errors).toEqual([]);
    expect(document.documentElement.localName).toBe("feed");
    expect(document.getElementsByTagName("entry")).toHaveLength(1);
    expect(document.getElementsByTagName("title")[1]?.textContent).toBe(
      `Draws < results & "news"`,
    );
    expect(output).toContain("format=atom&amp;club=1");
    expect(output).not.toContain("< results");
  });
});
