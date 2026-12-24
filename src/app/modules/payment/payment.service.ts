import axios from "axios";
import httpStatus from "http-status";

import { prisma } from "../../lib/prisma";
import config from "../../config";
import { Role } from "../../../generated/prisma/enums";
import { AppError } from "../../utils/AppError";

const createPaymentInDb = async (
  bookingId: string,
  playerId: string,
) => {
  // Verify the player
  const player = await prisma.user.findUnique({
    where: {
      id: playerId,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
    },
  });

  if (!player || player.role !== Role.PLAYER) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Player not found",
    );
  }

  // Find the booking
  const booking = await prisma.booking.findUnique({
    where: {
      id: bookingId,
    },
  });

  if (!booking) {
    throw new AppError(
      httpStatus.NOT_FOUND,
      "Booking not found",
    );
  }

  // Verify booking ownership
  if (booking.playerId !== playerId) {
    throw new AppError(
      httpStatus.FORBIDDEN,
      "You are not allowed to pay for this booking",
    );
  }

  // Check booking status
  if (booking.status !== "PENDING") {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "This booking is not available for payment",
    );
  }

  const now = new Date();

  // Check booking expiration
  if (booking.expiresAt <= now) {
    await prisma.booking.update({
      where: {
        id: booking.id,
      },
      data: {
        status: "EXPIRED",
      },
    });

    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Payment time has expired for this booking",
    );
  }

  //  Validate booking amount
  if (booking.amount <= 0) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Invalid booking amount",
    );
  }

  //  Check successful payment
  const existingPayment = await prisma.payment.findFirst({
    where: {
      bookingId: booking.id,
      status: "SUCCESS",
    },
  });

  if (existingPayment) {
    throw new AppError(
      httpStatus.CONFLICT,
      "Payment has already been completed",
    );
  }

  // Generate transaction ID
  const transId = `TRX_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  //  Prepare SSLCommerz payment data
  const paymentData = new URLSearchParams({
    store_id: config.ssl_commerz_store_id,
    store_passwd: config.ssl_commerz_store_pass,

    total_amount: String(booking.amount),
    currency: "BDT",
    tran_id: transId,

    success_url: `${config.app_url}/api/v1/payments/confirm?playerId=${playerId}&tranId=${transId}&status=success`,
    fail_url: `${config.app_url}/api/v1/payments/confirm?playerId=${playerId}&tranId=${transId}&status=fail`,
    cancel_url: `${config.app_url}/api/v1/payments/confirm?playerId=${playerId}&tranId=${transId}&status=cancel`,

    cus_name: player.name,
    cus_email: player.email,
    cus_add1: "N/A",
    cus_add2: "N/A",
    cus_city: "Dhaka",
    cus_state: "N/A",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone:"017888651806",

    product_name: "Turf Booking",
    product_category: "Sports",
    product_profile: "general",
    shipping_method: "NO",
  });

  // Initialize SSLCommerz payment
  const response = await axios.post(
    "https://sandbox.sslcommerz.com/gwprocess/v4/api.php",
    paymentData.toString(),
    {
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
    },
  );

  const gatewayData = response.data;
console.log(gatewayData,"gateway data")
  // Verify gateway initialization response
  if (
    gatewayData.status !== "SUCCESS" ||
    !gatewayData.GatewayPageURL
  ) {
    throw new AppError(
      httpStatus.BAD_GATEWAY,
      "Failed to initialize SSLCommerz payment",
    );
  }

  // Create payment record after successful initialization
  const payment = await prisma.payment.create({
    data: {
      booking: {
        connect: {
          id: booking.id,
        },
      },
      transactionId: transId,
      amount: booking.amount,
      status: "INITIATED",
    },
  });

  return {
    paymentId: payment.id,
    transactionId: transId,
    amount: booking.amount,
    paymentGatewayUrl: gatewayData.GatewayPageURL,
  };
};





const verifySslCommerzPayment = async (
  transId: string,
  status: string,
  val_id?: string,
) => {
  // Find the payment using transaction ID
  const payment = await prisma.payment.findUnique({
    where: { transactionId: transId },
    include: {
      booking: true,
    },
  });

  if (!payment) {
    throw new AppError(httpStatus.NOT_FOUND, "Payment not found");
  }

  //  Already verified: prevent duplicate processing
  if (payment.status === "SUCCESS") {
    return {
      message: "Payment already verified",
      payment,
    };
  }

  if (payment.status !== "INITIATED") {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "This payment is not available for verification",
    );
  }

  //  Handle failed payment callback
  // Callback status is not trusted for successful payment.
  if (status === "FAILED" || status === "fail") {
    await prisma.payment.update({
      where: { transactionId: transId },
      data: { status: "FAILED" },
    });

    return { message: "Payment failed" };
  }

  //  Handle cancelled payment callback
  if (status === "CANCELLED" || status === "cancel") {
    await prisma.payment.update({
      where: { transactionId: transId },
      data: { status: "CANCELLED" },
    });

    return { message: "Payment cancelled" };
  }

  //Successful callback must contain val_id
  if (!val_id) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "SSLCommerz validation ID is missing",
    );
  }

  //  Verify payment directly with SSLCommerz
  const validationUrl =
    "https://sandbox.sslcommerz.com/validator/api/validationserverAPI.php";

  const response = await axios.get(validationUrl, {
    params: {
      val_id,
      store_id: config.ssl_commerz_store_id,
      store_passwd: config.ssl_commerz_store_pass,
      format: "json",
    },
  });

  const paymentData = response.data;

  // Check SSLCommerz validation response
  if (
    paymentData.status !== "VALID" &&
    paymentData.status !== "VALIDATED"
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "SSLCommerz payment validation failed",
    );
  }

  //  Compare SSLCommerz data with your database
  if (
    paymentData.tran_id !== payment.transactionId ||
    Number(paymentData.amount) !== payment.amount ||
    paymentData.currency !== "BDT"
  ) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Payment information does not match",
    );
  }

  //  Update Payment and Booking in one transaction
  const verifiedPayment = await prisma.$transaction(async (tx) => {
    const currentPayment = await tx.payment.findUniqueOrThrow({
      where: { transactionId: transId },
      include: {
        booking: true,
      },
    });

    // Protect against duplicate callback processing
    if (currentPayment.status === "SUCCESS") {
      return currentPayment;
    }

    if (currentPayment.status !== "INITIATED") {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        "Payment is no longer available for verification",
      );
    }

    // Save successful payment
    const updatedPayment = await tx.payment.update({
      where: { transactionId: transId },
      data: {
        status: "SUCCESS",
        valId: val_id,
        paidAt: new Date(),
      },
      include: {
        booking: true,
      },
    });

    // Confirm booking only if it is still pending and not expired
    const now = new Date();

    if (
      updatedPayment.booking.status === "PENDING" &&
      updatedPayment.booking.expiresAt > now
    ) {
      await tx.booking.update({
        where: { id: updatedPayment.bookingId },
        data: { status: "CONFIRMED" },
      });
    } else if (updatedPayment.booking.status === "PENDING") {
      // Payment succeeded, but booking time expired.
      await tx.booking.update({
        where: { id: updatedPayment.bookingId },
        data: { status: "EXPIRED" },
      });
    }

    return updatedPayment;
  });

  return {
    message: "Payment verification completed",
    payment: verifiedPayment,
  };
};




export const paymentServices = {
  createPaymentInDb,
  verifySslCommerzPayment
};