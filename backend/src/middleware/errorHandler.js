export const notFound = (req, res, next) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.originalUrl}`,
  });
};

export const errorHandler = (error, req, res, next) => {
  console.error(error);

  const statusCode = error.code === 11000 ? 409 : error.statusCode || 500;

  const message =
  error.code === 11000
    ? "An account with this email already exists"
    : statusCode === 500
      ? "Internal server error"
      : error.message;

  res.status(statusCode).json({
    success: false,
    message,
  });
};
