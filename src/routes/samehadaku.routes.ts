import { Router } from "express";
import { serverCache } from "@middlewares/cache.js";
import samehadakuController from "@controllers/samehadaku.controller.js";

const samehadakuRouter = Router();

samehadakuRouter.get("/", samehadakuController.getRoot);
samehadakuRouter.get("/home", serverCache(30), samehadakuController.getHome);
samehadakuRouter.get("/anime", serverCache(30), samehadakuController.getAnimeList);
samehadakuRouter.get("/schedule", serverCache(60), samehadakuController.getSchedule);
samehadakuRouter.get("/search", serverCache(30), samehadakuController.getSearchedAnimes);
samehadakuRouter.get("/anime/:slug", serverCache(720), samehadakuController.getAnimeDetails);
samehadakuRouter.get("/episode/:slug", serverCache(360), samehadakuController.getEpisodeDetails);
samehadakuRouter.get("/player", samehadakuController.getPlayer);
samehadakuRouter.get("/player-api/:endpoint", samehadakuController.getPlayerApi);

export default samehadakuRouter;
