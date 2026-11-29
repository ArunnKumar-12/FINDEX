
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();

// =====================================
// CONFIGURATION
// =====================================

const PORT = process.env.PORT || 5001;

const FRONTEND_URL = "https://findex-2.onrender.com";

// =====================================
// CORS CONFIGURATION
// =====================================

app.use(cors({
    origin: [
        FRONTEND_URL,
        "http://localhost:3000",
        "http://localhost:5173"
    ],
    methods: [
        "GET",
        "POST",
        "PUT",
        "PATCH",
        "DELETE",
        "OPTIONS"
    ],
    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ]
}));

// =====================================
// BODY PARSER
// =====================================

app.use(express.json({ limit: "10mb" }));

app.use(express.urlencoded({
    extended: true,
    limit: "10mb"
}));

// =====================================
// STATIC FILES
// =====================================

app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"))
);

// =====================================
// API ROUTES
// =====================================

app.use("/api/auth", require("./routes/authRoutes"));

app.use("/api/items", require("./routes/itemRoutes"));

app.use("/api/claims", require("./routes/claimRoutes"));

// =====================================
// HEALTH CHECK
// =====================================

app.get("/api/health", (req, res) => {

    res.status(200).json({
        success: true,
        message: "FINDEX Backend is running successfully!",
        database:
            mongoose.connection.readyState === 1
                ? "Connected"
                : "Disconnected",
        status: mongoose.connection.readyState
    });

});

// =====================================
// HOME ROUTE
// =====================================

app.get("/", (req, res) => {

    res.status(200).json({
        success: true,
        message: "Welcome to FINDEX Backend API",
        frontend: FRONTEND_URL,
        endpoints: {
            health: "/api/health",
            auth: "/api/auth",
            items: "/api/items",
            claims: "/api/claims"
        }
    });

});

// =====================================
// 404 HANDLER
// =====================================

app.use((req, res) => {

    res.status(404).json({
        success: false,
        message: "Requested API route not found"
    });

});

// =====================================
// ERROR HANDLER
// =====================================

app.use((err, req, res, next) => {

    console.error("Server Error:", err.message);

    res.status(err.status || 500).json({
        success: false,
        message: err.message || "Internal Server Error"
    });

});

// =====================================
// DATABASE AND SERVER START
// =====================================

const startServer = async () => {

    try {

        if (!process.env.MONGO_URI) {
            throw new Error(
                "MONGO_URI is missing in environment variables"
            );
        }

        await mongoose.connect(process.env.MONGO_URI);

        console.log("✅ MongoDB Connected Successfully!");

        console.log(
            "MongoDB Connection Status:",
            mongoose.connection.readyState
        );

        app.listen(PORT, "0.0.0.0", () => {

            console.log(
                `🚀 FINDEX Backend running on port ${PORT}`
            );

            console.log(
                `🌐 Frontend: ${FRONTEND_URL}`
            );

        });

    } catch (error) {

        console.error(
            "❌ Database/Server Startup Error:",
            error.message
        );

        process.exit(1);

    }

};

// =====================================
// START APPLICATION
// =====================================

startServer();
