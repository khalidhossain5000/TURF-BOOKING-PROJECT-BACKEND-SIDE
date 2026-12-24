import { UploadApiResponse } from "cloudinary";
import { ICreateTurfPayload, IUpdateTurfPayload } from "./turf.interface";
import { cloudinary } from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import httpStatus from "http-status"
import { prisma } from "../../lib/prisma";
import { IQuery } from "../../interfaces/interfaces";
import { TurfWhereInput } from "../../../generated/prisma/models";
import { z } from "zod";


const createTurfInDb = async (turfImage: Express.Multer.File, payload: ICreateTurfPayload,ownerId:string) => {

    const { name, area, city, address, description, pricePerHour, closeHour, openHour, sportTypes } = payload

    //turf image upload starts
    const turfImageUploadResult = await new Promise<UploadApiResponse>(
        (resolve, reject) => {
            cloudinary.uploader.upload_stream({
                resource_type: "image"
            },
                (err, result) => {
                    if (err) {
                        return reject(err)
                    }
                    if (!result) {
                        return reject(
                            new AppError(
                                httpStatus.INTERNAL_SERVER_ERROR,
                                "No result returned from Cloudinary"
                            )
                        );
                    }
                    resolve(result);
                }

            )
                .end(turfImage.buffer);

        }
    )



    const result=await prisma.turf.create({
        data:{
            ownerId,
            name,
            area,
            city,
            address,
            pricePerHour,
            description,
            closeHour,
            openHour,
            imageUrl:turfImageUploadResult.secure_url,
            sportTypes
        }
    })


    return result

}


const getAllTurfsFromDb = async (query: IQuery) => {
    const limit = query.limit ? Number(query.limit) : 10;
    const page = query.page ? Number(query.page) : 1;
    const skip = (page - 1) * limit;
    const sortBy = query.sortBy ? query.sortBy : "createdAt";
    const sortOrder = query.sortOrder ? query.sortOrder : "desc"


    const andConditions: TurfWhereInput[] = []


    //Searching
    if (query.searchTerm) {
        andConditions.push({
            OR: [
                { name: { contains: query.searchTerm, mode: "insensitive" } },
                { address: { contains: query.searchTerm, mode: "insensitive" } },
                { city: { contains: query.searchTerm, mode: "insensitive" } },
                { area: { contains: query.searchTerm, mode: "insensitive" } },
              
                {
                    description: {
                        contains: query.searchTerm,
                        mode: "insensitive",
                    },
                },

            ],
        });
    }

    //filtering
    

 


    const allTurfs = await prisma.turf.findMany({
        where: {
            AND: andConditions.length > 0 ? andConditions : undefined
        },
        take: limit,
        skip: skip,
        orderBy: {
            [sortBy]: sortOrder
        },
        include: {
           bookings:true,
           owner:{
            omit:{
                password:true
            }
           }
        }
    })

    const totalTurfCount = await prisma.turf.count({
        where: {
            AND: andConditions
        }
    })


    return {
        data: allTurfs,
        meta: {
            page,
            limit,
            total: totalTurfCount,
            totalPages: Math.ceil(totalTurfCount / limit)
        }
    }







}

const getMyTurfsFromDb = async (
  ownerId: string,
  options: { page?: string; limit?: string },
) => {
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
  const skip = (page - 1) * limit;
  const where = { ownerId, isActive: true };

  const [data, total] = await Promise.all([
    prisma.turf.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take: limit,
    }),
    prisma.turf.count({ where }),
  ]);

  return {
    data,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
};

const getTurfDetailsFromDb = async (turfId: string) => {
    const turf = await prisma.turf.findUnique({
        where: { id: turfId },
        include: {
            bookings: true,
            owner: {
                omit: {
                    password: true
                }
            }
        }
    })

    if (!turf) {
        throw new AppError(httpStatus.NOT_FOUND, "Turf not found")
    }

    return turf
}

const updateTurfInDb = async (
  turfImage: Express.Multer.File | undefined,
  payload: IUpdateTurfPayload,
  turfId: string,
  ownerId: string,
) => {
  const turf = await prisma.turf.findUnique({ where: { id: turfId } });

  // Deleted turfs (isActive = false) are treated as not found
  if (!turf || !turf.isActive) {
    throw new AppError(httpStatus.NOT_FOUND, "Turf not found");
  }

  // Owners can only update their own turf
  if (turf.ownerId !== ownerId) {
    throw new AppError(httpStatus.FORBIDDEN, "This is not your turf");
  }

  if (!turfImage && Object.keys(payload).length === 0) {
    throw new AppError(httpStatus.BAD_REQUEST, "Nothing to update");
  }

  // Use the new value if sent, otherwise the saved one
  const openHour = payload.openHour ?? turf.openHour;
  const closeHour = payload.closeHour ?? turf.closeHour;

  if (openHour >= closeHour) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Closing hour must be after opening hour",
    );
  }

  let imageUrl: string | undefined;

  if (turfImage) {
    const uploadResult = await new Promise<UploadApiResponse>(
      (resolve, reject) => {
        cloudinary.uploader
          .upload_stream({ resource_type: "image" }, (err, result) => {
            if (err || !result) {
              return reject(
                new AppError(
                  httpStatus.INTERNAL_SERVER_ERROR,
                  "Image upload failed",
                ),
              );
            }
            resolve(result);
          })
          .end(turfImage.buffer);
      },
    );
    imageUrl = uploadResult.secure_url;
  }

  const { name, city, area, address, description, sportTypes, pricePerHour } =
    payload;

  // Prisma skips undefined fields, so they keep their old values
  return prisma.turf.update({
    where: { id: turfId },
    data: {
      name,
      city,
      area,
      address,
      description,
      sportTypes,
      pricePerHour,
      openHour,
      closeHour,
      imageUrl,
    },
  });
};



//delete

const deleteTurfFromDb = async (turfId: string, ownerId: string) => {
  const turf = await prisma.turf.findUnique({ where: { id: turfId } });

  if (!turf || !turf.isActive) {
    throw new AppError(httpStatus.NOT_FOUND, "Turf not found");
  }

  // Owners can only delete their own turf
  if (turf.ownerId !== ownerId) {
    throw new AppError(httpStatus.FORBIDDEN, "This is not your turf");
  }

  // Today date, to match the date only column
  const today = new Date(
    new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" }),
  );

  // Block delete if there are upcoming bookings
  const upcomingBooking = await prisma.booking.findFirst({
    where: {
      turfId,
      date: { gte: today },
      OR: [
        { status: { in: ["PAID", "CONFIRMED"] } },
        { status: "PENDING", expiresAt: { gt: new Date() } }, // payment in progress
      ],
    },
  });

  if (upcomingBooking) {
    throw new AppError(
      httpStatus.CONFLICT,
      "This turf has upcoming bookings, so it cannot be deleted",
    );
  }

  // Soft delete keep the row for booking and payment history
  await prisma.turf.update({
    where: { id: turfId },
    data: { isActive: false },
  });
};






const getTurfSlotsFromDb = async (
  turfId: string,
  date: string,
) => {
  // 1. Validate date format
  if (!z.iso.date().safeParse(date).success) {
    throw new AppError(
      httpStatus.BAD_REQUEST,
      "Date must be like YYYY-MM-DD",
    );
  }

  // 2. Find the turf
  const turf = await prisma.turf.findUnique({
    where: { id: turfId },
  });

  if (!turf || !turf.isActive) {
    throw new AppError(httpStatus.NOT_FOUND, "Turf not found");
  }

  const now = new Date();
  const bookingDate = new Date(`${date}T00:00:00.000Z`);

  // 3. Update expired pending bookings
  await prisma.booking.updateMany({
    where: {
      turfId,
      date: bookingDate,
      status: "PENDING",
      expiresAt: { lte: now },
    },
    data: {
      status: "EXPIRED",
    },
  });

  // 4. Get active bookings for this date
  const bookings = await prisma.booking.findMany({
    where: {
      turfId,
      date: bookingDate,
      OR: [
        { status: "CONFIRMED" },
        {
          status: "PENDING",
          expiresAt: { gt: now },
        },
      ],
    },
    select: {
      startHour: true,
      endHour: true,
    },
  });

  // 5. Generate hourly slots
  const slots = [];

  for (let hour = turf.openHour; hour < turf.closeHour; hour++) {
    const isBooked = bookings.some(
      (booking) =>
        hour >= booking.startHour && hour < booking.endHour,
    );

    // Bangladesh time (UTC+6)
    const slotStart = new Date(
      `${date}T${String(hour).padStart(2, "0")}:00:00+06:00`,
    );

    const isPast = slotStart <= now;

    slots.push({
      startHour: hour,
      endHour: hour + 1,
      price: turf.pricePerHour,
      isAvailable: !isBooked && !isPast,
    });
  }

  return slots;
};

export const turfServices = {
    createTurfInDb,
    getAllTurfsFromDb,
    getMyTurfsFromDb,
    getTurfDetailsFromDb,
    updateTurfInDb,
    getTurfSlotsFromDb,
    deleteTurfFromDb
}