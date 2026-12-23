import { IRegisterPayload } from "./auth.interface"
import httpStatus from "http-status";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import config from "../../config";
const registerUserInDb=async(payload:IRegisterPayload)=>{
    const {name,email,password,role}=payload
    //check if user exist
    const isUserExists=await prisma.user.findFirst({
        where:{
            email
        }
    })
    if (isUserExists) throw new AppError(httpStatus.CONFLICT, "User already exists with this email,Please login");


    //hash password

	const hashedPassword = await bcrypt.hash(password, config.bcrypt_salt_rounds as string);

    //create user in db

    const result=await prisma.user.create({
        data:{
            name,
            email,
            password:hashedPassword,
            role
        }
    })

    return result

}



export const authServices = {
    registerUserInDb
}