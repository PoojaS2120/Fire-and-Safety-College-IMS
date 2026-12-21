const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');

// NOT inside private_uploads: that folder is served publicly by app.js.
const DIR = path.join(__dirname, '../../../../secure_uploads/expenses');

const TYPES = {
  '.pdf': { mime: 'application/pdf', magic: [0x25, 0x50, 0x44, 0x46] },
  '.jpg': { mime: 'image/jpeg', magic: [0xff, 0xd8, 0xff] },
  '.jpeg': { mime: 'image/jpeg', magic: [0xff, 0xd8, 0xff] },
  '.png': { mime: 'image/png', magic: [0x89, 0x50, 0x4e, 0x47] },
};

const bad = (message) => Object.assign(new Error(message), { statusCode: 400 });

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 },
}).array('files', 5);

// Checks every file before writing any of them.
const expenseUpload = (req, res, next) => {
  parser(req, res, async (err) => {
    if (err) return next(bad(`Upload failed: ${err.message} (max 5 files, 5 MB each)`));
    if (!req.files?.length) return next(bad('Attach at least one file in the "files" field'));

    for (const file of req.files) {
      const type = TYPES[path.extname(file.originalname).toLowerCase()];
      if (!type || !type.magic.every((byte, i) => file.buffer[i] === byte)) {
        return next(bad(`Only real PDF, JPG and PNG files are allowed: ${file.originalname}`));
      }
    }

    try {
      await fs.promises.mkdir(DIR, { recursive: true });
      req.documents = [];
      for (const file of req.files) {
        const ext = path.extname(file.originalname).toLowerCase();
        const stored = `${crypto.randomUUID()}${ext}`;
        await fs.promises.writeFile(path.join(DIR, stored), file.buffer);
        req.documents.push({
          original_name: path.basename(file.originalname),
          stored_name: stored,
          mime_type: TYPES[ext].mime,
          size: file.size,
          uploaded_by: req.user.id,
        });
      }
      next();
    } catch (e) {
      next(e);
    }
  });
};

module.exports = { expenseUpload, DIR };