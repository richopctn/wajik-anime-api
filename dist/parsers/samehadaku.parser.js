import samehadakuConfig from "../configs/samehadaku.config.js";
const { baseUrl } = samehadakuConfig;
function absoluteUrl(href) {
    try {
        return new URL(href, baseUrl).toString();
    }
    catch {
        return href;
    }
}
function cleanText(value) {
    return String(value || "")
        .replace(/\s+/g, " ")
        .trim();
}
function slugFromHref(href) {
    try {
        const pathname = new URL(href, baseUrl).pathname.replace(/^\/|\/$/g, "");
        const segments = pathname.split("/").filter(Boolean);
        return segments[segments.length - 1] || "";
    }
    catch {
        return "";
    }
}
function normalizeEpisode(value) {
    return cleanText(value)
        .replace(/^eps?\.?\s*/i, "")
        .replace(/\s*eps?\.?$/i, "")
        .trim();
}
function seriesNameFromEpisode(title) {
    return cleanText(title).replace(/\s*[-–—]?\s*Episode\s+[\d.]+\s*$/i, "").trim();
}
function parseCards(document, selector) {
    return document.querySelectorAll(selector).map((card) => {
        const anchor = card.querySelector("a");
        const href = anchor?.getAttribute("href") || "";
        const img = card.querySelector("img");
        return {
            title: cleanText(card.querySelector(".sw-kartu-judul")?.text || img?.getAttribute("alt") || ""),
            slug: slugFromHref(href),
            url: absoluteUrl(href),
            poster: absoluteUrl(img?.getAttribute("src") || ""),
            episode: normalizeEpisode(card.querySelector(".jarvis-eps")?.text),
            type: cleanText(card.querySelector(".sw-kartu-tipe")?.text),
            status: cleanText(card.querySelector(".sw-kartu-status")?.text),
            rating: cleanText(card.querySelector(".sw-kartu-rating")?.text),
        };
    });
}
function parseEpisodeCards(document, selector) {
    return document.querySelectorAll(selector).map((card) => {
        const anchor = card.querySelector("a");
        const href = anchor?.getAttribute("href") || "";
        const img = card.querySelector("img");
        const title = cleanText(card.querySelector(".sw-eps-judul a")?.text || anchor?.getAttribute("title") || "");
        const episodeAnchor = card
            .querySelectorAll(".sw-eps-baris a")
            .find((link) => /episode/i.test(link.text || ""));
        return {
            title,
            seriesName: seriesNameFromEpisode(title),
            slug: slugFromHref(href),
            url: absoluteUrl(href),
            poster: absoluteUrl(img?.getAttribute("src") || ""),
            episode: cleanText(episodeAnchor?.text).replace(/episode\s*/i, "") || "1",
            releasedOn: card.querySelector("time")?.getAttribute("datetime") || "",
        };
    });
}
function parseEpisodeListItems(document, selector) {
    return document.querySelectorAll(selector).map((item) => {
        const childAnchor = item.querySelector("a");
        const anchor = childAnchor || ((item.rawTagName || "").toLowerCase() === "a" ? item : null);
        const href = anchor?.getAttribute("href") || "";
        const title = cleanText(item.querySelector(".sw-eps-list-judul")?.text ||
            item.querySelector(".sw-eps-lain-judul")?.text ||
            anchor?.getAttribute("title") ||
            "");
        const number = cleanText(item.querySelector(".sw-eps-list-nomor")?.text);
        const timeElement = item.querySelector("time");
        return {
            title,
            episode: number || cleanText(title.match(/episode\s*([\d.]+)/i)?.[1]),
            url: absoluteUrl(href),
            releasedOn: timeElement?.getAttribute("datetime") || cleanText(timeElement?.text),
        };
    });
}
function parseServers(document) {
    return document
        .querySelectorAll(".sw-server")
        .map((button) => ({
        title: cleanText(button.text),
        url: absoluteUrl(button.getAttribute("data-src") || ""),
    }))
        .filter((server) => server.url);
}
const samehadakuParser = {
    parseHome(document) {
        const genreList = document
            .querySelectorAll("a.sw-chip")
            .filter((chip) => (chip.getAttribute("href") || "").includes("/genre/"))
            .map((chip) => {
            const href = chip.getAttribute("href") || "";
            return {
                title: cleanText(chip.text),
                slug: slugFromHref(href),
                url: absoluteUrl(href),
            };
        })
            .filter((genre) => genre.title);
        const uniqueGenres = [...new Map(genreList.map((genre) => [genre.slug, genre])).values()];
        return {
            topAiring: parseCards(document, ".sw-top10 article.sw-kartu"),
            latestEpisodes: parseEpisodeCards(document, ".sw-terbaru article.sw-eps"),
            movieList: document.querySelectorAll(".sw-movie").map((card) => {
                const anchor = card.querySelector("a");
                const href = anchor?.getAttribute("href") || "";
                const img = card.querySelector("img");
                return {
                    title: cleanText(card.querySelector(".sw-movie-judul a")?.text || anchor?.getAttribute("title") || ""),
                    slug: slugFromHref(href),
                    url: absoluteUrl(href),
                    poster: absoluteUrl(img?.getAttribute("src") || ""),
                    episode: normalizeEpisode(card.querySelector(".jarvis-eps")?.text),
                    type: "Movie",
                    status: "",
                    rating: "",
                };
            }),
            genreList: uniqueGenres,
        };
    },
    parseAnimeList(document) {
        return parseCards(document, "article.sw-kartu");
    },
    parseSchedule(document) {
        const scheduleList = document.querySelectorAll("section.sw-jadwal-hari").map((section) => {
            const day = cleanText(section.querySelector(".sw-jadwal-nama")?.text);
            const animeList = section.querySelectorAll("li.sw-jadwal-item").map((item) => {
                const anchor = item.querySelector("a.sw-jadwal-poster") || item.querySelector("a");
                const href = anchor?.getAttribute("href") || "";
                const img = item.querySelector("img");
                const meta = item.querySelector(".sw-jadwal-meta");
                const episodeAnchor = meta?.querySelectorAll("a").find((link) => /episode/i.test(link.text || ""));
                const metaText = cleanText(meta?.text);
                return {
                    title: cleanText(item.querySelector(".sw-jadwal-judul")?.text || ""),
                    slug: slugFromHref(href),
                    url: absoluteUrl(href),
                    poster: absoluteUrl(img?.getAttribute("src") || ""),
                    episode: cleanText(episodeAnchor?.text).replace(/episode\s*/i, "") || "1",
                    time: metaText.match(/(\d{1,2}:\d{2})/)?.[1] || "",
                };
            });
            return { day, animeList };
        });
        return { scheduleList };
    },
    parseAnimeDetails(document, slug) {
        const rawTitle = cleanText(document.querySelector("h1.sw-h1")?.text);
        const title = rawTitle.replace(/\s*sub\s*indo\s*$/i, "").trim();
        const infoList = document.querySelectorAll(".sw-info .sw-info-baris").map((row) => ({
            label: cleanText(row.querySelector("dt")?.text),
            value: cleanText(row.querySelector("dd")?.text),
        }));
        const synopsis = document
            .querySelectorAll(".sw-sinopsis-teks p")
            .map((paragraph) => cleanText(paragraph.text))
            .filter(Boolean);
        const genreList = document
            .querySelectorAll(".sw-chip-genre a")
            .map((genre) => cleanText(genre.text))
            .filter(Boolean);
        const episodeList = parseEpisodeListItems(document, ".sw-eps-list-item");
        return {
            title,
            slug,
            url: `${baseUrl}/anime/${slug}/`,
            poster: absoluteUrl(document.querySelector(".sw-profil-poster img")?.getAttribute("src") || ""),
            rating: cleanText(document.querySelector(".sw-rating-angka")?.text),
            status: cleanText(document.querySelector(".sw-profil-status")?.text),
            synopsis,
            genreList: [...new Set(genreList)],
            infoList,
            episodeList,
            latestEpisode: episodeList[0] || null,
        };
    },
    parseEpisodeDetails(document, slug) {
        const title = cleanText(document.querySelector("h1.sw-h1")?.text).replace(/\s*sub\s*indo\s*$/i, "").trim();
        const label = cleanText(document.querySelector(".sw-label-eps .sw-label-sub")?.text);
        const episodeNumber = label.match(/episode\s*([\d.]+)/i)?.[1] || title.match(/episode\s*([\d.]+)/i)?.[1] || "";
        const breadcrumb = document.querySelectorAll('nav.sw-remah a[href*="/anime/"]');
        const seriesAnchor = breadcrumb[breadcrumb.length - 1];
        const seriesHref = absoluteUrl(seriesAnchor?.getAttribute("href") || "");
        const seriesName = cleanText(seriesAnchor?.text);
        const timeElement = document.querySelector(".sw-label-eps time");
        const releasedOn = timeElement?.getAttribute("datetime") || cleanText(timeElement?.text);
        const serverList = parseServers(document);
        const streamingUrl = absoluteUrl(document.querySelector("#sw-iframe")?.getAttribute("src") || serverList[0]?.url || "");
        const prevAnchor = document.querySelector('.sw-navigasi-eps a[rel="prev"]');
        const nextAnchor = document.querySelector('.sw-navigasi-eps a[rel="next"]');
        const relatedList = parseEpisodeListItems(document, ".sw-eps-lain-item")
            .map((item) => ({ ...item, episode: item.episode || "" }))
            .filter((item, index, list) => list.findIndex((other) => other.url === item.url) === index);
        return {
            title,
            episodeNumber,
            seriesName,
            seriesSlug: slugFromHref(seriesHref),
            seriesHref,
            poster: absoluteUrl(document.querySelector('meta[property="og:image"]')?.getAttribute("content") || ""),
            releasedOn,
            streamingUrl,
            serverList,
            hasPrevEpisode: Boolean(prevAnchor),
            prevEpisode: prevAnchor
                ? { title: cleanText(prevAnchor.text), url: absoluteUrl(prevAnchor.getAttribute("href") || "") }
                : null,
            hasNextEpisode: Boolean(nextAnchor),
            nextEpisode: nextAnchor
                ? { title: cleanText(nextAnchor.text), url: absoluteUrl(nextAnchor.getAttribute("href") || "") }
                : null,
            relatedList: relatedList.slice(0, 12),
        };
    },
};
export default samehadakuParser;
