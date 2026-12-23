import { Router } from "express";
import { validateRequest } from "../../middleware/validateRequest";
import { authValidation } from "./authValidation";
import { authController } from "./auth.controller";

const router = Router();

//register user

router.post("/",validateRequest(authValidation.registerSchema),authController.registerUser)



export const authRoutes=router
