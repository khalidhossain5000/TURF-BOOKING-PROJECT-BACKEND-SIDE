import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status"
import { authServices } from "./auth.service";
import config from "../../config";
import { AppError } from "../../utils/AppError";

const registerUser = catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const payload = req.body

    const result = await authServices.registerUserInDb(payload)


    const { accessToken, refreshToken, createdUser } = result;
    //cookie set
    res.cookie("accessToken", accessToken, {
        httpOnly: true,
        secure: config.node_env === "development" ? false : true,
        sameSite: config.node_env === "development" ? "lax" : "none",
        maxAge: 1000 * 60 * 60 * 24, // 24 hour or 1 day
    });
    res.cookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: config.node_env === "development" ? false : true,
        sameSite: config.node_env === "development" ? "lax" : "none",

        maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
    });

    sendResponse(res, {
        success: true,
        statusCode: httpStatus.CREATED,
        message: "User registration is successfull",
        data: result

    })
})




const loginUser = catchAsync(async (req: Request, res: Response) => {



  const payload = req.body;

  const { accessToken, refreshToken } = await authServices.loginUserFromDb(payload);

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
    sameSite:config.node_env==="development" ? "lax" : "none",
    maxAge: 1000 * 60 * 60 * 24, // 24 hour or 1 day
   
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
    sameSite:config.node_env==="development" ? "lax" : "none",

    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  });

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: "User Login successfull",
    data: {
      accessToken,
      refreshToken,
    },
  });
});

//refresh token to get new accesstoken

const refreshToken = catchAsync(async (req: Request, res: Response) => {
  if (!req.cookies.refreshToken) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Refresh token is missing");
  }
  const result = await authServices.refreshToken(req.cookies.refreshToken);
  const { accessToken, refreshToken: newRefreshToken } = result;

  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
    sameSite:config.node_env==="development" ? "lax" : "none",

    maxAge: 1000 * 60 * 60 * 24, // 24 hour or 1 day
   
  });
  res.cookie("refreshToken", newRefreshToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
    sameSite:config.node_env==="development" ? "lax" : "none",

    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "New tokens generated successfully",
    data: {
      accessToken,
      refreshToken: newRefreshToken,
    },
  });
});





const googleLoginUser = catchAsync(async (req: Request, res: Response) => {
  const payload = req.body;
  const result = await authServices.googleLogin(payload);

  const { accessToken, refreshToken } = result;
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
    sameSite:config.node_env==="development" ? "lax" : "none",
    maxAge: 1000 * 60 * 60 * 24, // 24 hour or 1 day
  });
  res.cookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: config.node_env==="development" ? false : true ,
       sameSite:config.node_env==="development" ? "lax" : "none",

    maxAge: 1000 * 60 * 60 * 24 * 7, // 7 days
  });

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: "Google Login successfull",
    data: {
      accessToken,
      refreshToken,
    },
  });
});







export const authController = {
    registerUser,
    loginUser,
    googleLoginUser
}