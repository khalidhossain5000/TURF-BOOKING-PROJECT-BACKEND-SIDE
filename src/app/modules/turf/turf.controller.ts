import httpStatus from "http-status"
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { turfServices } from "./turf.service";
import { AppError } from "../../utils/AppError";


const createTurf=catchAsync(async(req:Request,res:Response)=>{
    const turfImageFile=req.file as Express.Multer.File | undefined
    const payload=req.body
    const ownerId=req.user?.userId

    if(!turfImageFile) throw new AppError(httpStatus.BAD_REQUEST, "Turf image is required  add a image")

    const result=await turfServices.createTurfInDb(turfImageFile,payload,ownerId as string)

        sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Turf is created successfully",
        data: result,
    });

})




export const turfController={
    createTurf
}