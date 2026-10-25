import { Router } from "express";

import authRouter from "../modules/auth/auth.route.js";
import challengeRouter from "../modules/gamification/challenge.route.js";
import healthRouter from "../modules/health/health.route.js";
import leaguesRouter from "../modules/leagues/leagues.route.js";
import matchesRouter from "../modules/matches/matches.route.js";
import syncRouter from "../modules/matches/sync.route.js";
import playerRouter from "../modules/players/player.route.js";
import searchRoute from "../modules/search/search.router.js";
import teamRouter from "../modules/teams/team.route.js";
import themesRouter from "../modules/theme/theme.route.js";
import userRouter from "../modules/user/user.route.js";
import visitorRoute from "../modules/user/visitor.route.js";

const router = Router();

router.use("/auth", authRouter);
router.use("/challenge", challengeRouter);
router.use("/health", healthRouter);
router.use("/leagues", leaguesRouter);
router.use("/matches", matchesRouter);
router.use("/", searchRoute);
router.use("/sync", syncRouter);
router.use("/player", playerRouter);
router.use("/team", teamRouter);
router.use("/themes", themesRouter);
router.use("/user", userRouter);
router.use("/analytics", visitorRoute);

export default router;
