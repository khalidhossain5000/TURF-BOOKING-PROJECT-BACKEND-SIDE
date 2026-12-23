import type { NextFunction, Request, Response } from "express";

import httpsStatus from "http-status";
import { catchAsync } from "../../utils/catchAsync";
import { sendResponse } from "../../utils/sendResponse";
import { paymentServices } from "./payment.service";
import config from "../../config";

const createPayment = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
    const bookingId=req.body.bookingId
  
    const playerId = req.user?.userId;
    const result = await paymentServices.createPaymentInDb(
      bookingId,
      playerId as string,
    );
    sendResponse(res, {
      statusCode: httpsStatus.CREATED,
      success: true,
      message: "Payment is  created for the booking",
      data: result,
    });
  },
);




//payment confirm cotorler

const verifySslCommerzPayment = catchAsync(
  async (req: Request, res: Response, next: NextFunction) => {
  
    const {  tranId, status } = req.query;

    const val_id = req.body.val_id;


    await paymentServices.verifySslCommerzPayment(
      tranId as string,
      status as string,
      val_id,
     
    );

    if (status === "success") {
      return res.redirect(`${config.payment_result_redirect_base_url}/success.html`);
    }

    if (status === "fail") {
      return res.redirect(`${config.payment_result_redirect_base_url}/failed.html`);
    }

    return res.redirect(`${config.payment_result_redirect_base_url}/cancel.html`);
  },
);





export const paymentController = {
    createPayment,
    verifySslCommerzPayment
}