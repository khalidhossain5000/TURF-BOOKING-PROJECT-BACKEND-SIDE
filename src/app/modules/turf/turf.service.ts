import { UploadApiResponse } from "cloudinary";
import { ICreateTurfPayload } from "./turf.interface";
import { cloudinary } from "../../lib/cloudinary";
import { AppError } from "../../utils/AppError";
import httpStatus from "http-status"
import { prisma } from "../../lib/prisma";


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



export const turfServices = {
    createTurfInDb
}