import { z } from "zod";

const createTurfSchema = z
  .object({
    name: z.string("Turf name is required").min(2, "Turf name is too short"),
    city: z.string("City is required").min(2, "City name is too short"),
    area: z.string("Area is required").min(2, "Area name is too short"),
    address: z.string("Address is required").min(5, "Please write the full address"),
    description: z.string().optional(), // not required

    sportTypes: z.array(
      z.enum(["FOOTBALL", "CRICKET", "BADMINTON"], "Invalid sport type"),
      "Select at least one sport",
    ),

    // "coerce" turns the text "500" into the number 500
    pricePerHour: z.coerce.number("Price must be a number").positive("Price must be more than 0"),
    openHour: z.coerce.number("Opening hour must be a number").int().min(0).max(23),
    closeHour: z.coerce.number("Closing hour must be a number").int().min(1).max(24),
  })
  // closing time must be after opening time
  .refine((turf) => turf.openHour < turf.closeHour, {
    message: "Closing hour must be after opening hour",
    path: ["closeHour"],
  });

  
const updateTurfSchema = z
  .object(createTurfSchema.shape) // reuse the same fields, without the create refine
  .partial()
  .refine((turf) => Object.keys(turf).length > 0, {
    message: "Provide at least one field to update",
  });

export const turfValidation = { createTurfSchema, updateTurfSchema };