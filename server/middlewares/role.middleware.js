export const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(
        { sucess: false,
          message: "Unauthorized" });
    }

    const { role } = req.user;
    if (!allowedRoles.includes(req.user.role)) {

      return res.status(403).json({ sucess: false, message: "Forbidden: You do not have permission to access this resource." });
    }

    next(); 
  };
};