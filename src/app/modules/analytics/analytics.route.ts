import { Router } from "express";
import { Role } from "../../../generated/prisma/enums";
import { auth } from "../../middleware/checkAuth";
import { analyticsController } from "./analytics.controller";

const router = Router();

router.get(
  "/dashboard",
  auth(Role.ADMIN, Role.OWNER, Role.PLAYER),
  analyticsController.getDashboardReport,
);

export const analyticsRoutes = router;
