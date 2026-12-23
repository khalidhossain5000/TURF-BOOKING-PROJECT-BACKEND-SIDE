import { Router } from "express";
import { auth } from "../../middleware/checkAuth";
import { Role } from "../../../generated/prisma/enums";
import { upload } from "../../lib/multer";
import { validateRequest } from "../../middleware/validateRequest";
import { turfController } from "./turf.controller";
import { turfValidation } from "./turf.validation";

const router = Router();

router.post(
  "/",auth(Role.OWNER), upload.single("image"), validateRequest(turfValidation.createTurfSchema),turfController.createTurf, 
);

export const turfRoutes = router;
