import { Request, Response } from "express";
import httpStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { bookingServices } from "./booking.service";

const createBooking = catchAsync(async (req: Request, res: Response) => {
  
  const result = await bookingServices.createBookingInDb(req.body, req.user!.userId);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.CREATED,
    message: "Booking created. Please pay within 10 minutes",
    data: result,
  });
});





const getMyBookings = catchAsync(async (req: Request, res: Response) => {
  const result = await bookingServices.getMyBookingsFromDb(
    req.user!.userId,
    {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 10,
    },
  );

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "My bookings retrieved successfully",
    meta: result.meta,
    data: result.data,
  });
});



export const bookingController = { createBooking  , getMyBookings};