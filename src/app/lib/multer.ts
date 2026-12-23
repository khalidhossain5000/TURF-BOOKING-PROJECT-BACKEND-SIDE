import httpStatus from "http-status";
import multer from "multer";
import { AppError } from "../utils/AppError";

// Keep the uploaded file in memory (RAM), not on disk
const storage = multer.memoryStorage();

export const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB
  },
  // Accept image files only
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith("image/")) {
      return cb(new AppError(httpStatus.BAD_REQUEST, "Only image files are allowed"));
    }
    cb(null, true); // accept the file
  },
});