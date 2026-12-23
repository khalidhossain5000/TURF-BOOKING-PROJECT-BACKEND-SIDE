import { NextFunction, Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import httpStatus from "http-status"
import { authServices } from "./auth.service";
const registerUser=catchAsync(async(req:Request,res:Response,next:NextFunction)=>{
    const payload=req.body

    const result=await authServices.registerUserInDb(payload)

    sendResponse(res,{
        success:true,
        statusCode:httpStatus.CREATED,
        message:"User registration is successfull",
        data:result

    })
})


export const authController={
    registerUser
}