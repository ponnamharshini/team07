
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

//pls verify users login token
async function requireAuth(req, res, next) {
  const authorization = req.headers.authorization || "";
  const match = authorization.match(/^Bearer\s+(\S+)$/i);

  if (!match) {
    return res.status(401).json({
      message: "Please log in first."
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(
      match[1],
      process.env.JWT_SECRET,
      { algorithms: ["HS256"] }
    );
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired login session:/"
    });
  }

  if (!mongoose.isObjectIdOrHexString(decoded.id)) {
    return res.status(401).json({
      message: "Invalid login session:/"
    });
  }

  try {
    const user = await User.findById(decoded.id)
      .select("_id role");

    if (!user) {
      return res.status(401).json({
        message: "User not found :/"
      });
    }

    req.user = user;
    next();

  } catch (error) {
    return res.status(500).json({
      message: "Unable to verify user:/"
    });
  }
}

//based on the user role pls restric access
function requireRole(role) {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({
        message: "You dont have permission."
      });
    }

    next();
  };
}

module.exports = { requireAuth, requireRole };
