import { CitationFormat, PaperItem } from "./types";

function cleanField(value: string | null | undefined): string {
  return (value || "").replace(/\s+/g, " ").trim();
}

function makeCiteKey(paper: Pick<PaperItem, "authors" | "year" | "title">): string {
  const firstAuthor = (paper.authors[0] || "unknown")
    .split(/\s+/)
    .pop()!
    .toLowerCase()
    .replace(/[^a-z]/g, "");
  const year = paper.year || "nd";
  const word = (paper.title.match(/[a-zA-Z]{4,}/)?.[0] || "paper").toLowerCase();
  return `${firstAuthor || "author"}${year}${word}`;
}

function lastFirst(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length < 2) return name;
  const last = parts.pop()!;
  const initials = parts.map((p) => `${p.charAt(0).toUpperCase()}.`).join(" ");
  return `${last}, ${initials}`;
}

export function formatCitation(
  paper: Pick<PaperItem, "title" | "authors" | "year" | "venue" | "doi" | "url">,
  format: CitationFormat
): string {
  const title = cleanField(paper.title) || "Untitled";
  const authors = paper.authors.length > 0 ? paper.authors : ["Unknown Author"];
  const year = paper.year ? String(paper.year) : "n.d.";
  const venue = cleanField(paper.venue) || "Unknown venue";
  const doiUrl = paper.doi ? `https://doi.org/${paper.doi}` : paper.url;

  switch (format) {
    case "bibtex": {
      const key = makeCiteKey({ authors, year: paper.year, title });
      const authorStr = authors.join(" and ");
      const lines = [
        `@article{${key},`,
        `  title     = {${title}},`,
        `  author    = {${authorStr}},`,
        `  journal   = {${venue}},`,
      ];
      if (paper.year) lines.push(`  year      = {${paper.year}},`);
      if (paper.doi) lines.push(`  doi       = {${paper.doi}},`);
      if (paper.url) lines.push(`  url       = {${paper.url}},`);
      lines.push("}");
      return lines.join("\n");
    }

    case "apa": {
      const formattedAuthors =
        authors.length === 1
          ? lastFirst(authors[0])
          : authors.length <= 20
            ? `${authors
                .slice(0, -1)
                .map(lastFirst)
                .join(", ")}, & ${lastFirst(authors[authors.length - 1])}`
            : `${authors.slice(0, 19).map(lastFirst).join(", ")}, ... ${lastFirst(
                authors[authors.length - 1]
              )}`;
      return `${formattedAuthors} (${year}). ${title}. ${venue}.${
        doiUrl ? ` ${doiUrl}` : ""
      }`;
    }

    case "ieee": {
      const ieeeAuthors =
        authors.length > 6
          ? `${authors.slice(0, 1).join("")} et al.`
          : authors
              .map((a) => {
                const parts = a.trim().split(/\s+/);
                if (parts.length < 2) return a;
                const last = parts.pop()!;
                return `${parts.map((p) => `${p.charAt(0).toUpperCase()}.`).join(" ")} ${last}`;
              })
              .join(", ");
      return `${ieeeAuthors}, "${title}," ${venue}, ${year}.${
        paper.doi ? ` doi: ${paper.doi}.` : doiUrl ? ` [Online]. Available: ${doiUrl}` : ""
      }`;
    }

    case "mla": {
      const mlaAuthors =
        authors.length === 1
          ? `${authors[0]}.`
          : authors.length === 2
            ? `${authors[0]}, and ${authors[1]}.`
            : `${authors[0]}, et al.`;
      return `${mlaAuthors} "${title}." ${venue}, ${year}${
        doiUrl ? `, ${doiUrl}` : ""
      }.`;
    }

    case "ris": {
      const lines = ["TY  - JOUR", `TI  - ${title}`];
      for (const a of authors) lines.push(`AU  - ${a}`);
      if (paper.year) lines.push(`PY  - ${paper.year}`);
      lines.push(`JO  - ${venue}`);
      if (paper.doi) lines.push(`DO  - ${paper.doi}`);
      if (paper.url) lines.push(`UR  - ${paper.url}`);
      lines.push("ER  - ");
      return lines.join("\n");
    }
  }
}

export function exportMultipleCitations(
  papers: Pick<PaperItem, "title" | "authors" | "year" | "venue" | "doi" | "url">[],
  format: CitationFormat
): string {
  const separator = format === "bibtex" || format === "ris" ? "\n\n" : "\n\n";
  return papers.map((p) => formatCitation(p, format)).join(separator);
}
