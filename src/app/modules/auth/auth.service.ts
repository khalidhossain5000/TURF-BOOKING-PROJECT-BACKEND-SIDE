import { ILoginPayload, IRegisterPayload } from "./auth.interface"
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

	const hashedPassword = await bcrypt.hash(password, 10);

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

const loginUserFromDb = async (payload: ILoginPayload) => {
  // Find the user by email 
  const user = await prisma.user.findUnique({
    where: { email: payload.email },
  });

  // No user, or no password 
  if (!user || !user.password) {
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid email or password");
  }

  // Compare the plain password with the hashed password
  const isMatched = await bcrypt.compare(payload.password, user.password);

  if (!isMatched) {
    // Same message as above, so nobody can guess which emails exist
    throw new AppError(httpStatus.UNAUTHORIZED, "Invalid email or password");
  }

  // Blocked users are not allowed to log in
  if (user.status === "BANNED") {
    throw new AppError(httpStatus.FORBIDDEN, "Your account is Banned");
  }

  const jwtPayload = {
		userId: user.id,
		name: user.name,
		email: user.email,
		role: user.role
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
		refreshToken
	}

};


const refreshToken = async (token: string) => {
	const verifiedRefreshToken = jwtUtils.verifyToken(
		token,
		config.jwt_refresh_secret,
	);

	if (!verifiedRefreshToken.success || !verifiedRefreshToken.data) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			config.node_env === "development"
				? verifiedRefreshToken.error
				: "Invalid refresh token",
		);
	}

	const data = verifiedRefreshToken.data as JwtPayload;

	const user = await prisma.user.findUnique({
		where: { id: data.userId },
	});

	if (!user || user.status !== "ACTIVE") {
		throw new AppError(httpStatus.UNAUTHORIZED, "User is inactive or not found");
	}

	const jwtPayload = {
		userId: user.id,
		name: user.name,
		email: user.email,
		role: user.role,
	};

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
	};
};










export const authServices = {
    registerUserInDb,
    loginUserFromDb,
    refreshToken
}