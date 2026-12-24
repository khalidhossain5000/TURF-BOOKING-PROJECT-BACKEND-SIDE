import { IGoogleLoginPayload, ILoginPayload, IRegisterPayload, IRequestUser } from "./auth.interface"
import httpStatus from "http-status";
import bcrypt from "bcryptjs";
import { prisma } from "../../lib/prisma";
import { AppError } from "../../utils/AppError";
import config from "../../config";
import { JwtPayload, SignOptions } from "jsonwebtoken";
import { jwtUtils } from "../../utils/jwt";
import { TokenPayload } from "google-auth-library";
import { googleClient } from "../../lib/google-auth";
import { AuthProvider, Role, UserStatus } from "../../../generated/prisma/enums";

const registerUserInDb = async (payload: IRegisterPayload) => {
	const { name, email, password, role } = payload
	//check if user exist
	const isUserExists = await prisma.user.findFirst({
		where: {
			email
		}
	})
	if (isUserExists) throw new AppError(httpStatus.CONFLICT, "User already exists with this email,Please login");


	//hash password

	const hashedPassword = await bcrypt.hash(password, 10);

	//create user in db

	const createdUser = await prisma.user.create({
		data: {
			name,
			email,
			password: hashedPassword,
			role
		},
		omit: {
			password: true
		}
	})

	//create jwt payload
	const jwtPayload = {
		userId: createdUser.id,
		name: createdUser.name,
		email: createdUser.email,
		role: createdUser.role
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
		refreshToken,
		role:user?.role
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

const getMe = async (userInfo: IRequestUser) => {
	const user = await prisma.user.findUnique({
		where: { id: userInfo.userId },
		omit: { password: true },
	});

	if (!user || user.status !== UserStatus.ACTIVE) {
		throw new AppError(httpStatus.UNAUTHORIZED, "User is banned or not found");
	}

	return user;
};

const getAllUsersFromDb = async (options: { page?: string; limit?: string }) => {
	const page = Math.max(1, Number(options.page) || 1);
	const limit = Math.min(100, Math.max(1, Number(options.limit) || 10));
	const skip = (page - 1) * limit;
	const [data, total] = await Promise.all([
		prisma.user.findMany({
			omit: { password: true },
			orderBy: { createdAt: "desc" },
			skip,
			take: limit,
		}),
		prisma.user.count(),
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

const updateUserStatusInDb = async (userId: string, status: UserStatus) => {
	const user = await prisma.user.findUnique({ where: { id: userId } });
	if (!user) {
		throw new AppError(httpStatus.NOT_FOUND, "User not found");
	}

	return prisma.user.update({
		where: { id: userId },
		data: { status },
		omit: { password: true },
	});
};






//google login

const googleLogin = async (payload: IGoogleLoginPayload) => {
	let googleIdTokenPayload: TokenPayload | null | undefined = null;

	// Verify Google ID token
	try {
		const ticket = await googleClient.verifyIdToken({
			idToken: payload.idToken,
			audience: config.google_client_id,
		});

		googleIdTokenPayload = ticket.getPayload();
	} catch (error) {
		console.log("Google login id token failed", error);

		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Invalid or expired Google ID token"
		);
	}

	if (!googleIdTokenPayload) {
		throw new AppError(
			httpStatus.UNAUTHORIZED,
			"Invalid or expired Google ID token"
		);
	}

	if (!googleIdTokenPayload.email) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Email not found in Google account"
		);
	}

	if (!googleIdTokenPayload.name) {
		throw new AppError(
			httpStatus.BAD_REQUEST,
			"Name not found in Google account"
		);
	}

	const email = googleIdTokenPayload.email.trim().toLowerCase();
	const googleId = googleIdTokenPayload.sub;

	// First check existing Google user
	let user = await prisma.user.findUnique({
		where: {
			googleId,
		},
	});

	//  Existing Google user now need to checkif he is banned ornot
	if (user) {
		if (user.status === UserStatus.BANNED) {
			throw new AppError(
				httpStatus.FORBIDDEN,
				"User is banned"
			);
		}


	}

	//  If Google user not found, check email credential login
	if (!user) {
		const existingUser = await prisma.user.findUnique({
			where: {
				email,
			},
		});

		// 5. Same email exists as credential user
		if (existingUser) {


			if (existingUser.status === UserStatus.BANNED) {
				throw new AppError(
					httpStatus.FORBIDDEN,
					"User is banned"
				);
			}

			// Link Google account with existing user
			user = await prisma.user.update({
				where: {
					id: existingUser.id,
				},
				data: {
					googleId,
				},
			});
		}
	}

	// Completely new Google user
	if (!user) {

		//direclty trying to create account from loginpage is not allowed
		if (!payload.role) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Your account is not registered yet,Please create account from register page"
			);
		}
		// Public Google registration should not allow ADMIN login or create
		if (
			payload.role !== Role.OWNER &&
			payload.role !== Role.PLAYER
		) {
			throw new AppError(
				httpStatus.BAD_REQUEST,
				"Invalid registration role"
			);
		}

		user = await prisma.$transaction(async (tx) => {
			const createdUser = await tx.user.create({
				data: {
					name: googleIdTokenPayload!.name!,
					email,
					role: payload.role!,
					googleId,
					authProvider: AuthProvider.GOOGLE

				},

			});

			return createdUser;
		});
	}

	// 7. Final safety check
	if (!user) {
		throw new AppError(
			httpStatus.NOT_FOUND,
			"User not found"
		);
	}

	if (user.status === UserStatus.BANNED) {
		throw new AppError(
			httpStatus.FORBIDDEN,
			"User is banned"
		);
	}

	// 8. Generate JWT payload
	const jwtPayload = {
		userId: user.id,
		name: user.name,
		email: user.email,
		role: user.role,
	};

	const accessToken = jwtUtils.createToken(
		jwtPayload,
		config.jwt_access_secret,
		config.jwt_access_expires_in as SignOptions
	);

	const refreshToken = jwtUtils.createToken(
		jwtPayload,
		config.jwt_refresh_secret,
		config.jwt_refresh_expires_in as SignOptions
	);

	return {
		accessToken,
		refreshToken,
		role:user?.role
	};
};





export const authServices = {
	registerUserInDb,
	loginUserFromDb,
	refreshToken,
	googleLogin,
	getMe,
	getAllUsersFromDb,
	updateUserStatusInDb
}