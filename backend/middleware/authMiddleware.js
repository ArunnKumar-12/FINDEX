const jwt = require("jsonwebtoken");

const verifyToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith("Bearer ")) {
            return res.status(401).json({
                success: false,
                message: "Please login first"
            });
        }

        const token = authHeader.split(" ")[1];

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;

        console.log("Authenticated user:", {
            id: req.user.id,
            role: req.user.role
        });

        next();

    } catch (error) {
        console.log("Authentication error:", error.message);

        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

const verifyAdmin = (req, res, next) => {
    console.log("Backend user role:", req.user?.role);

    if (!req.user || String(req.user.role).trim().toLowerCase() !== "admin") {
        return res.status(403).json({
            success: false,
            message: "Admin access required",
            receivedRole: req.user?.role || "No role found"
        });
    }

    next();
};

module.exports = {
    verifyToken,
    verifyAdmin
};