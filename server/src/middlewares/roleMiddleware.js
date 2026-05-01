// middlewares/roleMiddleware.js

export const requireRole = (...allowedRoles) => {
  // normalize roles once (avoid case issues)
  const normalized = allowedRoles.map(r => r.toUpperCase());

  return (req, res, next) => {
    const userRole = req.user?.role?.toUpperCase();

    if (!userRole || !normalized.includes(userRole)) {
      return res.status(403).json({ message: "Access denied" });
    }

    next();
  };
};