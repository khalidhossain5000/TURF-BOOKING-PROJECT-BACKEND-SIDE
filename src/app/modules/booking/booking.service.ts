import { inspect } from "node:util";
import httpStatus from "http-status";
import { prisma } from "../../lib/prisma";
import { ICreateBookingPayload } from "./booking.interface";
import { AppError } from "../../utils/AppError";

const createBookingInDb = async (
  payload: ICreateBookingPayload,
  playerId: string,
) => {
  const { turfId, date, startHour, endHour } = payload;

  //  The turf must exist and be active
  const turf = await prisma.turf.findUnique({ where: { id: turfId } });
  if (!turf || !turf.isActive) {
    throw new AppError(httpStatus.NOT_FOUND, "Turf not found");
  }

  // The whole time range must be inside opening hours
  if (startHour < turf.openHour || endHour > turf.closeHour) {
    throw new AppError(httpStatus.BAD_REQUEST, "The turf is closed at this time");
  }

  //  No booking in the past (Bangladesh time is +06:00)
  const hour = String(startHour).padStart(2, "0");
  if (new Date(`${date}T${hour}:00:00+06:00`) <= new Date()) {
    throw new AppError(httpStatus.BAD_REQUEST, "You cannot book a past time");
  }

  const bookingDate = new Date(date);

  //ancel expired unpaid bookings so their time becomes free
  await prisma.booking.updateMany({
    where: {
      turfId,
      date: bookingDate,
      status: "PENDING",
      expiresAt: { lt: new Date() },
    },
    data: { status: "CANCELLED" },
  });

  try {
    // Save the booking; the server calculates the amount
    return await prisma.booking.create({
      data: {
        playerId,
        turfId,
        date: bookingDate,
        startHour,
        endHour,
        amount: (endHour - startHour) * turf.pricePerHour,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000), // 10 minutes
      },
    });
  } catch (error) {
    // The database rejected an overlapping time
    const details = inspect(error, { depth: 5 });
    if (details.includes("no_overlapping_booking") || details.includes("23P01")) {
      throw new AppError(httpStatus.CONFLICT, "This time is already booked");
    }
    throw error;
  }
};

export const bookingServices = { createBookingInDb };