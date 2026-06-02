const fs = require('fs');
const path = require('path');
const multer = require('multer');

const uploadsRoot = path.join(process.env.UPLOADS_ROOT || path.join(__dirname, '../../uploads'), 'applications');

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        const userFolder = String(req.userData?.userId || 'anonymous');
        const destination = path.join(uploadsRoot, userFolder);
        fs.mkdirSync(destination, { recursive: true });
        cb(null, destination);
    },
    filename: (req, file, cb) => {
        const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1E9)}`;
        const safeName = file.originalname
            .replace(/\.[^/.]+$/, '')
            .replace(/[^a-zA-Z0-9._-]/g, '_')
            .slice(0, 80);
        cb(null, `${safeName || 'resume'}-${uniqueSuffix}.pdf`);
    }
});

const fileFilter = (req, file, cb) => {
    const isPdfExtension = path.extname(file.originalname).toLowerCase() === '.pdf';
    const isPdfMime = file.mimetype === 'application/pdf';

    if (isPdfExtension && isPdfMime) {
        return cb(null, true);
    }

    const error = new Error('Only PDF resumes are allowed');
    error.statusCode = 400;
    return cb(error);
};

module.exports = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter
});
