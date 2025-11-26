// api/index.ts  
import app from "../src/app";
import { connectMongo } from "../src/db/mongoose";

export default async function handler(req: any, res: any) {
  try {
    await connectMongo();        // ensure DB ready for this request
    return app(req, res);        // let Express handle /health, /api/auth/login
  } catch (err: any) {
    console.error("Handler error:", err);
    res
      .status(500)
      .json({ message: "Database connection failed", error: err.message });
  }
}
