const multer = require('multer');
const path = require('path');
const fs = require('fs');

const uploadDir = path.join(__dirname, '../uploads');
fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname).toLowerCase()}`);
  },
});

const ALLOWED_EXT = [
  '.pdf', '.doc', '.docx', '.ppt', '.pptx', '.xls', '.xlsx', '.txt', '.md',
  '.zip', '.rar', '.7z', '.png', '.jpg', '.jpeg', '.gif', '.mp4', '.webm',
];

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!ALLOWED_EXT.includes(ext)) {
    const err = new Error(`Định dạng tệp ${ext || '(không rõ)'} không được hỗ trợ`);
    err.statusCode = 400;
    return cb(err);
  }
  cb(null, true);
};

// Tối đa 25MB / tệp
const upload = multer({ storage, fileFilter, limits: { fileSize: 25 * 1024 * 1024 } });

// multer đọc tên tệp theo latin1 -> chuyển lại sang UTF-8 để hiển thị đúng tiếng Việt
const fixFileName = (name = '') => Buffer.from(name, 'latin1').toString('utf8');

module.exports = { upload, fixFileName };
