//multer is a middleware for handling multi-part/form data, which is primary used for file uploading

import multer from "multer";

// storage
const storage = multer.memoryStorage();

// file filter
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith("image/")) {
    cb(null, true);
  } else {
    cb(new Error("only image files are allowed"), false);
  }
};

// multer instance
const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 }, //5MB
});

export default upload;
