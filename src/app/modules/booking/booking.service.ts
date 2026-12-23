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

  // Validate booking hours
  if (
    !Number.isInteger(startHour) ||
    !Number.isInteger(endHour) ||
    startHour >= endHour
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid booking time",
    );
  }

  // The turf must exist and be active
  const turf = await prisma.turf.findUnique({
    where: { id: turfId },
  });

  if (!turf || !turf.isActive) {
    throw new AppError(httpStatus.NOT_FOUND, "Turf not found");
  }

  // The whole time range must be inside opening hours
  if (startHour < turf.openHour || endHour > turf.closeHour) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "The turf is closed at this time",
    );
  }

  const now = new Date();

  // No booking in the past (Bangladesh time)
  const hour = String(startHour).padStart(2, "0");

  const slotStart = new Date(
    `${date}T${hour}:00:00+06:00`,
  );

  if (slotStart <= now) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "You cannot book a past time",
    );
  }

  const bookingDate = new Date(`${date}T00:00:00.000Z`);

  //  Update expired pending bookings
  await prisma.booking.updateMany({
    where: {
      turfId,
      date: bookingDate,
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
    },
  });

  try {
    // Create booking
    return await prisma.booking.create({
      data: {
        playerId,
        turfId,
        date: bookingDate,
        startHour,
        endHour,
        amount: (endHour - startHour) * turf.pricePerHour,
        expiresAt: new Date(Date.now() + 10 * 60 * 1000),
      },
    });
  } catch (error) {
    // Handle overlapping booking
    const details = inspect(error, { depth: 5 });

    if (
      details.includes("no_overlapping_booking") ||
      details.includes("23P01")
    ) {
      throw new AppError(
        httpStatus.CONFLICT,
        "This time is already booked",
      );
    }

    throw error;
  }
};





const getMyBookingsFromDb = async (
  playerId: string,
  options: {
    page?: number;
    limit?: number;
  },
) => {
  const page = Number(options.page) || 1;
  const limit = Number(options.limit) || 10;
  const skip = (page - 1) * limit;

  const result = await prisma.booking.findMany({
    where: {
      playerId,
    },
    include: {
      turf: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    skip,
    take: limit,
  });

  const total = await prisma.booking.count({
    where: {
      playerId,
    },
  });

  return {
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    data: result,
  };
};



const getOwnerBookingsFromDb = async (
  ownerId: string,
  query: { page?: string; limit?: string },
) => {
  const limit = query.limit ? Number(query.limit) : 10;
  const page = query.page ? Number(query.page) : 1;
  const skip = (page - 1) * limit;

  // Get owner's bookings
  const allBookings = await prisma.booking.findMany({
    where: {
      turf: {
        ownerId,
      },
    },
    take: limit,
    skip,
    orderBy: {
      createdAt: "desc",
    },
    include: {
      turf: true,
      player: {
        omit: {
          password: true,
        },
      },
    },
  });

  // Count total bookings
  const totalBookings = await prisma.booking.count({
    where: {
      turf: {
        ownerId,
      },
    },
  });

  return {
    data: allBookings,
    meta: {
      page,
      limit,
      total: totalBookings,
      totalPages: Math.ceil(totalBookings / limit),
    },
  };
};

const completeBookingInDb = async (
  bookingId: string,
  ownerId: string,
) => {
  // 1. Find the booking and verify ownership
  const booking = await prisma.booking.findFirst({
    where: {
      id: bookingId,
      turf: {
        ownerId,
      },
    },
  });

  if (!booking) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Booking not found",
    );
  }

  // 2. Only CONFIRMED bookings can be completed
  if (booking.status !== "CONFIRMED") {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Only confirmed bookings can be completed",
    );
  }

  // 3. Update booking status
  const result = await prisma.booking.update({
    where: {
      id: bookingId,
    },
    data: {
      status: "COMPLETED",
    },
  });

  return result;
};

export const bookingServices = { createBookingInDb,getMyBookingsFromDb,getOwnerBookingsFromDb,completeBookingInDb };