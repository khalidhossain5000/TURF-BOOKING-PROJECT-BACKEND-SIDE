import { Router } from "express";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { bookingValidation } from "./booking.validation";
import { Role } from "../../../generated/prisma/enums";
import { bookingController } from "./booking.controller";

const router = Router();

router.post("/", auth(Role.PLAYER),validateRequest(bookingValidation.createBookingSchema),bookingController.createBooking,);

export const bookingRoutes = router;
