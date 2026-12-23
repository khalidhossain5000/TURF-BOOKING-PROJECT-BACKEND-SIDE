import httpStatus from "http-status"
import type { Request, Response } from "express";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { turfServices } from "./turf.service";
import { AppError } from "../../utils/AppError";
import { turfValidation } from "./turf.validation";


const createTurf=catchAsync(async(req:Request,res:Response)=>{
    const turfImageFile=req.file as Express.Multer.File | undefined

    const ownerId=req.user?.userId

        const zodValidationResult = turfValidation.createTurfSchema.safeParse(JSON.parse(req.body.data))

    if (!zodValidationResult.success) {
        throw new AppError(httpStatus.BAD_REQUEST, zodValidationResult.error.issues[0].message);
    }
    const payload=zodValidationResult.data


    if(!turfImageFile) throw new AppError(httpStatus.BAD_REQUEST, "Turf image is required  add a image")

    const result=await turfServices.createTurfInDb(turfImageFile,payload,ownerId as string)

        sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Turf is created successfully",
        data: result,
    });

})


//get all turf with search filter
const getAllTurfs = catchAsync(async (req: Request, res: Response) => {


    const { data, meta } = await turfServices.getAllTurfsFromDb(req.query)
    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "All Turfs are Retrieved Successfully",
        data: data,
        meta: meta,
    });
});

const getTurfDetails = catchAsync(async (req: Request, res: Response) => {
    const result = await turfServices.getTurfDetailsFromDb(req.params.turfId as string);

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Turf details retrieved successfully",
        data: result,
    });
});

const updateTurf = catchAsync(async (req: Request, res: Response) => {
    const turfImageFile = req.file as Express.Multer.File | undefined;
    const ownerId = req.user?.userId;

    const zodValidationResult = turfValidation.updateTurfSchema.safeParse(
        JSON.parse(req.body.data),
    );

    if (!zodValidationResult.success) {
        throw new AppError(
            httpStatus.BAD_REQUEST,
            zodValidationResult.error.issues[0].message,
        );
    }
    const payload = zodValidationResult.data;

    const result = await turfServices.updateTurfInDb(
        turfImageFile,
        payload,
        req.params.turfId as string,
        ownerId as string,
    );

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Turf updated successfully",
        data: result,
    });
});

const deleteTurf = catchAsync(async (req: Request, res: Response) => {
    const ownerId = req.user?.userId;

    await turfServices.deleteTurfFromDb(
        req.params.id as string,
        ownerId as string,
    );

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Turf deleted successfully",
        data: null,
    });
});




const getTurfAvailability = catchAsync(
  async (req: Request, res: Response) => {
    const { turfId } = req.params;
    const { date } = req.query;

    // Validate date
    if (!date || typeof date !== "string") {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "A valid date is required",
      );
    }

    // Validate date format
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Date must be in YYYY-MM-DD format",
      );
    }

    // Validate actual calendar date
    const parsedDate = new Date(`${date}T00:00:00.000Z`);

    if (parsedDate.toISOString().slice(0, 10) !== date) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Invalid calendar date",
      );
    }

    const result = await turfServices.getTurfAvailabilityFromDb(
      turfId as string,
      date,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: "Turf availability retrieved successfully",
      data: result,
    });
  },
);



export const turfController={
    createTurf,
    getAllTurfs,
    getTurfDetails,
    updateTurf,
    deleteTurf,
    getTurfAvailability
}