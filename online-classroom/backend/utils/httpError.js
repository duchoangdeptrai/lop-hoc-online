class HttpError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Dùng: throw httpError(404, 'Không tìm thấy khóa học');
module.exports = (statusCode, message) => new HttpError(statusCode, message);
