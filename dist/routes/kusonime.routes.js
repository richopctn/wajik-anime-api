import { Router } from "express";
import { serverCache } from "../middlewares/cache.js";
import kusonimeController from "../controllers/kusonime.controller.js";
const kusonimeRouter = Router();
kusonimeRouter.get("/", kusonimeController.getRoot);
kusonimeRouter.get("/home", serverCache(30), kusonimeController.getHome);
kusonimeRouter.get("/search", serverCache(30), kusonimeController.getSearchedBatches);
kusonimeRouter.get("/anime/:slug", serverCache(720), kusonimeController.getBatchDetails);
export default kusonimeRouter;
