import { IRegisterPayload } from "./auth.interface"
import httpStatus from "http-status";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import config from "../../config";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import { jwtUtils } from "../../utils/jwt";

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

    const createdUser=await prisma.user.create({
        data:{
            name,
            email,
            password:hashedPassword,
            role
        },
        omit:{
            password:true
        }
    })

    //create jwt payload
    const jwtPayload={
        userId:createdUser.id,
        name:createdUser.name,
        email:createdUser.email,
        role:createdUser.role
    }

    const accessToken = jwtUtils.createToken(
		jwtPayload,
		config.jwt_access_secret,
		config.jwt_access_expires_in as SignOptions,
	);

	const refreshToken = jwtUtils.createToken(
		jwtPayload,
		config.jwt_refresh_secret,
		config.jwt_refresh_expires_in as SignOptions,
	);


    return {
        accessToken,
        refreshToken,
        createdUser
    }

}



export const authServices = {
    registerUserInDb
}