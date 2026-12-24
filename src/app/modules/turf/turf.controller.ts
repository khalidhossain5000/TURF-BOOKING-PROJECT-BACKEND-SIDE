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

const getMyTurfs = catchAsync(async (req: Request, res: Response) => {
    const result = await turfServices.getMyTurfsFromDb(req.user!.userId, {
        page: req.query.page as string,
        limit: req.query.limit as string,
    });

    sendResponse(res, {
        statusCode: httpStatus.OK,
        success: true,
        message: "Your turfs retrieved successfully",
        data: result.data,
        meta: result.meta,
    });
});

const getTurfDetails = catchAsync(async (req: Request, res: Response) => {
    const result = await turfServices.getTurfDetailsFromDb(req.params.id as string);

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
        req.params.id as string,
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




const getTurfSlots = catchAsync(
  async (req: Request, res: Response) => {
      // Which turf? Comes from the URL: /turfs/:id/slots
  const turfId = req.params.id as string;

  // Which day? Comes from the query: ?date=2026-12-25
  const date = req.query.date as string;

  // The service does the actual work
  const result = await turfServices.getTurfSlotsFromDb(turfId, date);

  sendResponse(res, {
    success: true,
    statusCode: httpStatus.OK,
    message: "Slots retrieved successfully",
    data: result,
  });
}
);



export const turfController={
    createTurf,
    getAllTurfs,
    getMyTurfs,
    getTurfDetails,
    updateTurf,
    getTurfSlots,
    deleteTurf
    
}