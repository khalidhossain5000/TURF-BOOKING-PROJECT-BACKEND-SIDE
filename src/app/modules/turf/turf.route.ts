import { Router } from "express";
import { auth } from "../../middleware/checkAuth";
import { Role } from "../../../generated/prisma/enums";
import { upload } from "../../lib/multer";
import { turfController } from "./turf.controller";

const router = Router();

router.post( "/",auth(Role.OWNER), upload.single("image"),turfController.createTurf, 
);

router.get("/",turfController.getAllTurfs)
router.get("/my-turfs", auth(Role.OWNER), turfController.getMyTurfs)
router.get("/:id",turfController.getTurfDetails)

router.get("/:id/slots", turfController.getTurfSlots);

router.patch("/:id",auth(Role.OWNER),  upload.single("image"),turfController.updateTurf,
);



router.delete("/:id", auth(Role.OWNER), turfController.deleteTurf);

export const turfRoutes = router;
