import { Router } from "express";
import { validateRequest } from "../../middleware/validateRequest";
import { authValidation } from "./authValidation";
import { authController } from "./auth.controller";

const router = Router();

//register user

router.post("/register",validateRequest(authValidation.registerSchema),authController.registerUser)

router.post("/login",validateRequest(authValidation.loginSchema),authController.loginUser)

export const authRoutes=router
