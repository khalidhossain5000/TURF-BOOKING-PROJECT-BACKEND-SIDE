import { Router } from "express";
import { validateRequest } from "../../middleware/validateRequest";
import { authValidation } from "./authValidation";
import { authController } from "./auth.controller";
import { auth } from "../../middleware/checkAuth";
import { Role } from "../../../generated/prisma/enums";

const router = Router();

//register user

router.post("/register",validateRequest(authValidation.registerSchema),authController.registerUser)

router.post("/login",validateRequest(authValidation.loginSchema),authController.loginUser)

router.post("/google-login",authController.googleLoginUser)

router.post("/refresh-token",authController.refreshToken)

router.get("/me",auth(Role.ADMIN,Role.OWNER,Role.PLAYER),authController.getMe)


router.post("/logout",authController.logout)

export const authRoutes=router
