import type { HTMLElement } from "node-html-parser";
import kusonimeConfig from "@configs/kusonime.config.js";
import type {
  IKuBatchGroup,
  IKuBatchRow,
  IKuDetails,
  IKuInfoItem,
  IKuPostListItem,
} from "@interfaces/kusonime.interface.js";

const { baseUrl } = kusonimeConfig;

const entityMap: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  hellip: "…",
  mdash: "—",
  ndash: "–",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  laquo: "«",
  raquo: "»",
  times: "×",
};

function decodeHtml(input: string): string {
  return input
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(parseInt(dec, 10)))
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => entityMap[String(name).toLowerCase()] ?? match);
}

function stripTags(input: string): string {
  return decodeHtml(
    input
      .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6])\s*\/?>/gi, " ")
      .replace(/<[^>]+>/g, ""),
  )
    .replace(/\s+/g, " ")
    .trim();
}

function absoluteUrl(href: string): string {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return href;
  }
}

function biggestPoster(img: HTMLElement | null): { poster: string; posterOriginal: string } {
  if (!img) return { poster: "", posterOriginal: "" };

  const srcset = img.getAttribute("srcset") || "";
  const srcsetUrls = srcset
    .split(",")
    .map((entry) => entry.trim().split(/\s+/)[0])
    .filter(Boolean);

  const poster = (srcsetUrls.length ? srcsetUrls[srcsetUrls.length - 1] : img.getAttribute("src")) || "";
  const posterOriginal = poster.replace(/-\d+x\d+(\.(?:jpe?g|png|webp|gif))$/i, "$1");

  return { poster: absoluteUrl(poster), posterOriginal: absoluteUrl(posterOriginal) };
}

const kusonimeParser = {
  parsePostList(json: string): IKuPostListItem[] {
    const parsed = JSON.parse(json) as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed.map((raw) => {
      const post = raw as Record<string, any>;

      return {
        title: stripTags(post.title?.rendered || ""),
        slug: String(post.slug || ""),
        url: String(post.link || ""),
        poster: "",
        featuredMedia: Number(post.featured_media) || null,
        type: null,
        date: post.date || null,
        excerpt: stripTags(post.excerpt?.rendered || "").slice(0, 180),
      };
    });
  },

  parseMediaMap(json: string): Map<number, string> {
    const parsed = JSON.parse(json) as unknown;
    const mediaMap = new Map<number, string>();

    if (!Array.isArray(parsed)) return mediaMap;

    parsed.forEach((raw) => {
      const media = raw as Record<string, any>;
      if (media?.id && media?.source_url) {
        mediaMap.set(Number(media.id), String(media.source_url));
      }
    });

    return mediaMap;
  },

  parseDetails(document: HTMLElement, slug: string): IKuDetails {
    const title = document.querySelector("h1.jdlz")?.text?.trim() || "";
    const posterData = biggestPoster(document.querySelector(".post-thumb img"));

    const infoList: IKuInfoItem[] = [];
    const genreList: string[] = [];

    document.querySelectorAll(".lexot .info p").forEach((paragraph) => {
      const labelElement = paragraph.querySelector("b");
      const label = labelElement?.text?.replace(/[:\s]+$/, "").trim() || "";
      if (!label) return;

      const linkList: IUrl[] = paragraph.querySelectorAll("a").map((anchor) => ({
        title: anchor.text?.trim() || "",
        url: absoluteUrl(anchor.getAttribute("href") || ""),
      }));

      const value = stripTags(
        paragraph.innerHTML.replace(/<b[^>]*>[\s\S]*?<\/b>/i, ""),
      )
        .replace(/^[:\s]+/, "")
        .trim();

      infoList.push({ label, value, linkList });

      if (/^genres?$/i.test(label)) {
        linkList.forEach((link) => {
          if (link.title) genreList.push(link.title);
        });
      }
    });

    const infoLabels = new Set(infoList.map((item) => item.label.toLowerCase()));
    const synopsis: string[] = [];

    document.querySelectorAll(".lexot p").forEach((paragraph) => {
      if (paragraph.closest(".info")) return;

      const hasLink = paragraph.querySelector("a") !== null;
      const text = stripTags(paragraph.innerHTML);
      const lower = text.toLowerCase();

      if (text.length < 70 || hasLink) return;
      if (/^(subtitle|lirik|sumber|download|anime sebelumnya|catatan|note)\b/i.test(lower)) return;
      if ([...infoLabels].some((label) => lower.startsWith(label))) return;

      synopsis.push(text);
    });

    const batchList: IKuBatchGroup[] = document
      .querySelectorAll(".smokeddlrh")
      .map((group) => {
        const groupTitle = group.querySelector(".smokettlrh")?.text?.trim() || "Download";

        const rowList: IKuBatchRow[] = group.querySelectorAll(".smokeurlrh").map((row) => {
          const label = row.querySelector("strong")?.text?.replace(/[:\s]+$/, "").trim() || "";
          const linkList: IUrl[] = row
            .querySelectorAll("a")
            .map((anchor) => ({
              title: anchor.text?.trim() || "",
              url: absoluteUrl(anchor.getAttribute("href") || ""),
            }))
            .filter((link) => link.url);

          return { label, linkList };
        });

        return { title: groupTitle, rowList: rowList.filter((row) => row.linkList.length) };
      })
      .filter((group) => group.rowList.length);

    const metaText = document.querySelector(".kategoz")?.text?.replace(/\s+/g, " ").trim() || "";
    const postedAt = metaText.match(/on\s+(.+?)\s*(?:<|\d+\s*Views|$)/)?.[1]?.trim() || null;
    const views = metaText.match(/([\d.,]+)\s*Views/i)?.[1] || null;

    return {
      title,
      slug,
      url: `${baseUrl}/${slug}/`,
      poster: posterData.poster,
      posterOriginal: posterData.posterOriginal,
      postedAt,
      views,
      infoList,
      genreList: [...new Set(genreList)],
      synopsis: [...new Set(synopsis)].slice(0, 8),
      batchList,
    };
  },
};

export default kusonimeParser;
