const multer = require('multer');
const { removeUploadedFileIfPresent } = require('./validateStudent');

const errorHandler = (err, req, res, _next) => {
  removeUploadedFileIfPresent(req);

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        message: `Profile photo exceeds maximum size of ${process.env.MAX_FILE_SIZE_MB || 5}MB.`,
        errors: { profilePhoto: 'File size is too large' },
      });
    }
    return res.status(400).json({
      success: false,
      message: err.message || 'File upload failed.',
    });
  }

  if (err.code === 11000) {
    const duplicateField = Object.keys(err.keyPattern || {})[0] || 'field';
    const fieldLabel =
      duplicateField === 'email'
        ? 'Email address'
        : duplicateField === 'registerNumber'
        ? 'Register number'
        : duplicateField;
    return res.status(409).json({
      success: false,
      message: `${fieldLabel} is already registered to another student.`,
      errors: {
        [duplicateField]: `This ${fieldLabel.toLowerCase()} is already in use`,
      },
    });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    Object.keys(err.errors || {}).forEach((key) => {
      errors[key] = err.errors[key].message;
    });
    return res.status(400).json({
      success: false,
      message: 'Student validation failed.',
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({
      success: false,
      message: 'Invalid student identifier format.',
    });
  }

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal server error',
  });
};

module.exports = errorHandler;
