import { Router } from "express";
import { paymentController } from "./payment.controller";
import { auth } from "../../middleware/checkAuth";
import { Role } from "../../../generated/prisma/enums";

const router = Router();
//post create payment
router.post("/create",auth(Role.PLAYER),paymentController.createPayment)
//payment confirm ssl
router.post("/confirm",paymentController.verifySslCommerzPayment)
export const paymentRoutes = router;
