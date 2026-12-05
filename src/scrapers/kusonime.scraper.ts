import kusonimeConfig from "@configs/kusonime.config.js";
import getHTML from "@helpers/getHTML.js";
import { parse, type HTMLElement } from "node-html-parser";

const { baseUrl } = kusonimeConfig;

const kusonimeScraper = {
  async scrapeDOM(pathname: string, ref?: string, sanitize: boolean = false): Promise<HTMLElement> {
    const html = await getHTML(baseUrl, pathname, ref, sanitize);
    const document = parse(html, {
      parseNoneClosedTags: true,
    });

    return document;
  },

  async scrapeREST(pathname: string): Promise<string> {
    return getHTML(baseUrl, pathname);
  },
};

export default kusonimeScraper;
