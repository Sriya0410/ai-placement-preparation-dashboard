const roleMiddleware = (...allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: "Unauthorized",
        });
      }

      const userRole = String(req.user.role || "").toUpperCase();
      const normalizedAllowedRoles = allowedRoles
        .flat()
        .map((role) => String(role).toUpperCase());

      if (!normalizedAllowedRoles.includes(userRole)) {
        return res.status(403).json({
          success: false,
          message: "Access denied",
        });
      }

      next();
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message || "Role middleware failed",
      });
    }
  };
};

module.exports = roleMiddleware;