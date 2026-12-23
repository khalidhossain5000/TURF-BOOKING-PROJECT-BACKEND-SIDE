import { UploadApiResponse } from "cloudinary";
import { ICreateTurfPayload } from "./turf.interface";
import { cloudinary } from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import httpStatus from "http-status"
import { prisma } from "../../lib/prisma";
import { IQuery } from "../../interfaces/interfaces";
import { TurfWhereInput } from "../../../generated/prisma/models";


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
           owner:true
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


export const turfServices = {
    createTurfInDb,
    getAllTurfsFromDb
}