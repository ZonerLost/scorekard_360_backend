// import { NextFunction, Request, Response } from "express";
// import jwt from "jsonwebtoken";
// import { env } from "../config/env";
// import { AppError } from "../utils/AppError";
// import type { UserRole, MembershipTier } from "../modules/user/user.model";

// export interface AuthUserPayload {
//   id: string;
//   role: UserRole;
//   membershipTier: MembershipTier;
// }

// export interface AuthRequest extends Request {
//   user?: AuthUserPayload;
// }

// export const requireAuth = (
//   req: AuthRequest,
//   _res: Response,
//   next: NextFunction
// ) => {
//   const header = req.headers.authorization;

//   if (!header || !header.startsWith("Bearer ")) {
//     return next(new AppError("Unauthorized", 401));
//   }

//   const token = header.split(" ")[1];

//   try {
//     // verify expects (token, secret), order was reversed previously
//     const decoded = jwt.verify(
//       token,
//       env.jwtSecret
//     ) as AuthUserPayload & jwt.JwtPayload;

//     req.user = {
//       id: decoded.id,
//       role: decoded.role,
//       membershipTier: decoded.membershipTier  || "free", // 👈 important
//     };

//     next();
//   } catch (err) {
//     return next(new AppError("Invalid or expired token", 401));
//   }
// };

// export const requireAdmin = (
//   req: AuthRequest,
//   _res: Response,
//   next: NextFunction
// ) => {
//   if (!req.user || req.user.role !== "admin") {
//     return next(new AppError("Forbidden", 403));
//   }
//   next();
// };



import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { User, UserRole, MembershipTier } from "../modules/user/user.model";

export interface AuthUserPayload {
  id: string;
  role: UserRole;
  membershipTier: MembershipTier;
}

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: UserRole;
    membershipTier: MembershipTier;
  };
}

export const requireAuth = async (
  req: AuthRequest,
  _res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Unauthorized", 401));
  }

  const token = authHeader.split(" ")[1];

  try {
    const decoded = jwt.verify(token, env.jwtSecret) as AuthUserPayload;

    // 🟢 Always fetch fresh user from DB
    const user = await User.findById(decoded.id).select("role membershipTier");
    if (!user) {
      return next(new AppError("Unauthorized", 401));
    }

    req.user = {
      id: user._id.toString(),
      role: user.role,
      membershipTier: user.membershipTier,
    };

    // optional debug log:
    // console.log("AUTH USER", req.user);

    next();
  } catch (err) {
    console.error("JWT verify error:", err);
    next(new AppError("Unauthorized", 401));
  }
};

export const requireAdmin = (req: AuthRequest, _res: Response, next: NextFunction) => {
  if (!req.user || req.user.role !== "admin") {
    return next(new AppError("Forbidden", 403));
  }
  next();
};
