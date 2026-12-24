import { z } from "zod";

const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(50, "Password is too long"),
  role: z.enum(["PLAYER", "OWNER"]).default("PLAYER"),
});






const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email"),
  password: z.string().min(1, "Password is required"),
});

const updateUserStatusSchema = z.object({
  status: z.enum(["ACTIVE", "BANNED"]),
});


export const authValidation = {
    registerSchema,
    loginSchema,
    updateUserStatusSchema
}