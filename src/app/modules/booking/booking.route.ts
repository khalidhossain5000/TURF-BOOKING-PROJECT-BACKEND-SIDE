import { Router } from "express";
import { auth } from "../../middleware/checkAuth";
import { validateRequest } from "../../middleware/validateRequest";
import { bookingValidation } from "./booking.validation";
import { Role } from "../../../generated/prisma/enums";
import { bookingController } from "./booking.controller";

const router = Router();
// Get logged-in player's bookings
router.get(
  "/my-bookings",
  auth(Role.PLAYER),
  bookingController.getMyBookings,
);



router.post("/", auth(Role.PLAYER),validateRequest(bookingValidation.createBookingSchema),bookingController.createBooking,);



// Owner: Get all bookings of own turfs
router.get(
  "/owner-bookings",
  auth(Role.OWNER),
  bookingController.getOwnerBookings,
);

// Owner: Mark booking as completed
router.patch(
  "/:bookingId/complete",
  auth(Role.OWNER),
  bookingController.completeBooking,
);
export const bookingRoutes = router;
