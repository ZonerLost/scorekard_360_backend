import type { Multer } from "multer";
import type { MembershipTier, UserRole } from "../../modules/user/user.model";

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: UserRole;
        membershipTier: MembershipTier;
      };
      file?: Multer.File;
      files?:
        | { [fieldname: string]: Multer.File[] }
        | Multer.File[]
        | undefined;
    }
  }
}

export {};

