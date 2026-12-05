import kusonimeScraper from "../scrapers/kusonime.scraper.js";
import kusonimeParser from "../parsers/kusonime.parser.js";
import kusonimeSchema from "../schemas/kusonime.schema.js";
import setPayload from "../helpers/setPayload.js";
import * as v from "valibot";
const fields = "id,slug,title,link,date,excerpt,featured_media";
async function fetchPostList(params) {
    const searchParams = new URLSearchParams({
        per_page: "12",
        ...Object.fromEntries(Object.entries(params).map(([key, value]) => [key, String(value)])),
    });
    const json = await kusonimeScraper.scrapeREST(`/wp-json/wp/v2/posts?${searchParams.toString()}&_fields=${fields}`);
    const postList = kusonimeParser.parsePostList(json);
    const mediaIdList = [...new Set(postList.map((post) => post.featuredMedia).filter((id) => !!id))];
    if (mediaIdList.length) {
        try {
            const mediaJson = await kusonimeScraper.scrapeREST(`/wp-json/wp/v2/media?include=${mediaIdList.join(",")}&per_page=100&_fields=id,source_url`);
            const mediaMap = kusonimeParser.parseMediaMap(mediaJson);
            postList.forEach((post) => {
                post.poster = (post.featuredMedia && mediaMap.get(post.featuredMedia)) || "";
            });
        }
        catch {
            // poster opsional, abaikan jika media gagal diambil
        }
    }
    return postList;
}
const kusonimeController = {
    async getRoot(req, res, next) {
        const routes = [
            {
                method: "GET",
                path: "/kusonime",
                description: "Kusonime (batch download)",
                pathParams: [],
                queryParams: [],
            },
            {
                method: "GET",
                path: "/kusonime/home",
                description: "Update batch terbaru",
                pathParams: [],
                queryParams: [
                    {
                        key: "page",
                        value: "number",
                        defaultValue: "1",
                        required: false,
                    },
                ],
            },
            {
                method: "GET",
                path: "/kusonime/search",
                description: "Pencarian batch anime",
                pathParams: [],
                queryParams: [
                    {
                        key: "q",
                        value: "string",
                        defaultValue: null,
                        required: true,
                    },
                    {
                        key: "page",
                        value: "number",
                        defaultValue: "1",
                        required: false,
                    },
                ],
            },
            {
                method: "GET",
                path: "/kusonime/anime/{slug}",
                description: "Detail batch + link download",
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
            const { page } = v.parse(kusonimeSchema.query.latestUpdates, req.query);
            const postList = await fetchPostList({ page });
            res.json(setPayload(res, {
                data: { postList },
                pagination: {
                    currentPage: page,
                    prevPage: page > 1 ? page - 1 : null,
                    hasPrevPage: page > 1,
                    nextPage: page + 1,
                    hasNextPage: postList.length >= 12,
                    totalPages: null,
                },
            }));
        }
        catch (error) {
            next(error);
        }
    },
    async getSearchedBatches(req, res, next) {
        try {
            const { q, page } = v.parse(kusonimeSchema.query.searchedBatches, req.query);
            const postList = await fetchPostList({ search: q, page });
            res.json(setPayload(res, {
                data: { postList },
                pagination: {
                    currentPage: page,
                    prevPage: page > 1 ? page - 1 : null,
                    hasPrevPage: page > 1,
                    nextPage: page + 1,
                    hasNextPage: postList.length >= 12,
                    totalPages: null,
                },
            }));
        }
        catch (error) {
            next(error);
        }
    },
    async getBatchDetails(req, res, next) {
        try {
            const slug = String(req.params.slug || "").replace(/\/+$/, "");
            if (!slug) {
                res.status(400).json(setPayload(res, { message: "Slug tidak valid" }));
                return;
            }
            const document = await kusonimeScraper.scrapeDOM(`/${slug}/`);
            const details = kusonimeParser.parseDetails(document, slug);
            res.json(setPayload(res, { data: { details } }));
        }
        catch (error) {
            next(error);
        }
    },
};
export default kusonimeController;
