import kusonimeConfig from "../configs/kusonime.config.js";
import getHTML from "../helpers/getHTML.js";
import { parse } from "node-html-parser";
const { baseUrl } = kusonimeConfig;
const kusonimeScraper = {
    async scrapeDOM(pathname, ref, sanitize = false) {
        const html = await getHTML(baseUrl, pathname, ref, sanitize);
        const document = parse(html, {
            parseNoneClosedTags: true,
        });
        return document;
    },
    async scrapeREST(pathname) {
        return getHTML(baseUrl, pathname);
    },
};
export default kusonimeScraper;
