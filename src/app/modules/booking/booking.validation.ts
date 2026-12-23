import { z } from "zod";

const hourSchema = z.coerce.number("Hour must be a number").int().min(0).max(24);

const createBookingSchema = z
  .object({
    turfId: z.uuid("Invalid turf id"),
    date: z.iso.date("Date must be like 2026-12-25"),
    startHour: hourSchema,
    endHour: hourSchema,
  })
  .refine((data) => data.endHour > data.startHour, {
    message: "End hour must be after start hour",
    path: ["endHour"],
  });

export const bookingValidation = { createBookingSchema };