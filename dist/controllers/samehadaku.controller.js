import samehadakuScraper from "../scrapers/samehadaku.scraper.js";
import samehadakuParser from "../parsers/samehadaku.parser.js";
import samehadakuSchema from "../schemas/samehadaku.schema.js";
import samehadakuConfig from "../configs/samehadaku.config.js";
import setPayload from "../helpers/setPayload.js";
import getHTML from "../helpers/getHTML.js";
import { sanitizePlayerHtml } from "../helpers/sanitizePlayer.js";
import * as v from "valibot";
const { animeListPath, ongoingPath, completedPath, schedulePath } = samehadakuConfig;
const PAGE_SIZE = 30;
function listPath(basePath, page) {
    return page > 1 ? `${basePath}/page/${page}/` : `${basePath}/`;
}
const samehadakuController = {
    async getRoot(req, res, next) {
        const routes = [
            {
                method: "GET",
                path: "/samehadaku",
                description: "Samehadaku",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/samehadaku/home",
                description: "Halaman utama (top 10, episode terbaru, movie)",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/samehadaku/anime",
                description: "Daftar semua anime (paginasi)",
                pathParams: [],
                queryParams: [
                    {
                        key: "page",
                        value: "number",
                        defaultValue: "1",
                        required: false,
                    },
                    {
                        key: "status",
                        value: '"ongoing" | "completed"',
                        defaultValue: null,
                        required: false,
                    },
                ],
            },
            {
                method: "GET",
                path: "/samehadaku/schedule",
                description: "Jadwal rilis anime per hari",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/samehadaku/search",
                description: "Pencarian anime",
                pathParams: [],
                queryParams: [
                    {
                        key: "q",
                        value: "string",
                        defaultValue: null,
                        required: true,
                    },
                ],
            },
            {
                method: "GET",
                path: "/samehadaku/anime/{slug}",
                description: "Detail anime berdasarkan slug",
                pathParams: [
                    {
                        key: "slug",
                        value: "string",
                        defaultValue: null,
                        required: true,
                    },
                ],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/samehadaku/episode/{slug}",
                description: "Detail episode + server streaming",
                pathParams: [
                    {
                        key: "slug",
                        value: "string",
                        defaultValue: null,
                        required: true,
                    },
                ],
                queryParams: [],
            },
        ];
        res.json(setPayload(res, {
            message: "Status: OK 🚀",
            data: { routes },
        }));
    },
    async getHome(req, res, next) {
        try {
            const document = await samehadakuScraper.scrapeDOM("/");
            const home = samehadakuParser.parseHome(document);
            res.json(setPayload(res, { data: home }));
        }
        catch (error) {
            next(error);
        }
    },
    async getAnimeList(req, res, next) {
        try {
            const { page, status } = v.parse(samehadakuSchema.query.animeList, req.query);
            const basePath = status === "ongoing" ? ongoingPath : status === "completed" ? completedPath : animeListPath;
            const document = await samehadakuScraper.scrapeDOM(listPath(basePath, page));
            const animeList = samehadakuParser.parseAnimeList(document);
            const hasNextPage = animeList.length >= PAGE_SIZE;
            res.json(setPayload(res, {
                data: { animeList },
                pagination: {
                    currentPage: page,
                    prevPage: page > 1 ? page - 1 : null,
                    hasPrevPage: page > 1,
                    nextPage: hasNextPage ? page + 1 : null,
                    hasNextPage,
                    totalPages: null,
                },
            }));
        }
        catch (error) {
            next(error);
        }
    },
    async getSchedule(req, res, next) {
        try {
            const document = await samehadakuScraper.scrapeDOM(`${schedulePath}/`);
            const schedule = samehadakuParser.parseSchedule(document);
            res.json(setPayload(res, { data: schedule }));
        }
        catch (error) {
            next(error);
        }
    },
    async getSearchedAnimes(req, res, next) {
        try {
            const { q } = v.parse(samehadakuSchema.query.searchedAnimes, req.query);
            const document = await samehadakuScraper.scrapeDOM(`/?s=${encodeURIComponent(q)}`);
            const animeList = samehadakuParser.parseAnimeList(document);
            res.json(setPayload(res, { data: { animeList } }));
        }
        catch (error) {
            next(error);
        }
    },
    async getAnimeDetails(req, res, next) {
        try {
            const slug = String(req.params.slug || "").replace(/\/+$/, "");
            if (!slug) {
                res.status(400).json(setPayload(res, { message: "Slug tidak valid" }));
                return;
            }
            const document = await samehadakuScraper.scrapeDOM(`/anime/${slug}/`);
            const details = samehadakuParser.parseAnimeDetails(document, slug);
            res.json(setPayload(res, { data: { details } }));
        }
        catch (error) {
            next(error);
        }
    },
    async getEpisodeDetails(req, res, next) {
        try {
            const slug = String(req.params.slug || "").replace(/\/+$/, "");
            if (!slug) {
                res.status(400).json(setPayload(res, { message: "Slug tidak valid" }));
                return;
            }
            const document = await samehadakuScraper.scrapeDOM(`/nonton/${slug}/`);
            const details = samehadakuParser.parseEpisodeDetails(document, slug);
            res.json(setPayload(res, { data: { details } }));
        }
        catch (error) {
            next(error);
        }
    },
    async getPlayer(req, res, next) {
        try {
            const rawUrl = String(req.query.url || "");
            if (!rawUrl) {
                res.status(400).json(setPayload(res, { message: "Query url diperlukan" }));
                return;
            }
            const target = new URL(rawUrl);
            const hostname = target.hostname.replace(/^www\./, "");
            // Hanya proxy pemutar keluarga puterin/putarin (hindari open proxy).
            if (!/(^|\.)(puterin|putarin)\.biz$/.test(hostname)) {
                res.status(400).json(setPayload(res, { message: "Host pemutar tidak diizinkan" }));
                return;
            }
            const origin = `${target.protocol}//${target.host}`;
            const html = await getHTML(origin, `${target.pathname}${target.search}`, origin);
            const proxyBase = `${req.protocol}://${req.get("host")}/samehadaku/player-api`;
            const clean = sanitizePlayerHtml(html, origin, proxyBase);
            res
                .status(200)
                .set({
                "Content-Type": "text/html; charset=utf-8",
                "Cache-Control": "public, max-age=300",
            })
                .send(clean);
        }
        catch (error) {
            next(error);
        }
    },
    async getPlayerApi(req, res, next) {
        try {
            const endpoint = String(req.params.endpoint || "").replace(/[^a-z]/gi, "");
            if (!["pk", "view"].includes(endpoint)) {
                res.status(400).json(setPayload(res, { message: "Endpoint tidak diizinkan" }));
                return;
            }
            // Hapus marker internal kita sebelum meneruskan.
            const params = new URLSearchParams(req.url.includes("?") ? req.url.slice(req.url.indexOf("?") + 1) : "");
            const origin = params.get("__origin") || "https://putarin.biz";
            params.delete("__origin");
            const host = new URL(origin).hostname.replace(/^www\./, "");
            if (!/(^|\.)(puterin|putarin)\.biz$/.test(host)) {
                res.status(400).json(setPayload(res, { message: "Host tidak diizinkan" }));
                return;
            }
            const qs = params.toString();
            const target = `${origin}/api/${endpoint}${qs ? `?${qs}` : ""}`;
            const html = await getHTML(origin, `/api/${endpoint}${qs ? `?${qs}` : ""}`, origin);
            res
                .status(200)
                .set({ "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" })
                .send(html);
        }
        catch (error) {
            next(error);
        }
    },
};
export default samehadakuController;
