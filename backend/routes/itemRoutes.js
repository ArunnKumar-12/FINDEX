const express = require("express");
const multer = require("multer");
const path = require("path");
const Item = require("../models/Item");
const { verifyToken } = require("../middleware/authMiddleware");

const router = express.Router();

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, path.join(__dirname, "../uploads"));
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        const allowed = /jpeg|jpg|png|webp/;
        const valid = allowed.test(path.extname(file.originalname).toLowerCase());

        if (valid && file.mimetype.startsWith("image/")) {
            cb(null, true);
        } else {
            cb(new Error("Only JPG, PNG and WEBP images are allowed"));
        }
    }
});

// REPORT ITEM
router.post("/report", verifyToken, upload.single("image"), async (req, res) => {
    try {
        const { itemName, description, category, status, location, contact } = req.body;

        if (!itemName || !description || !category || !status || !location || !contact) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required fields"
            });
        }

        if (!["Lost", "Found"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Status must be Lost or Found"
            });
        }

        const item = await Item.create({
            itemName,
            description,
            category,
            status,
            location,
            contact,
            image: req.file ? `/uploads/${req.file.filename}` : "",
            reportedBy: req.user.id
        });

        res.status(201).json({
            success: true,
            message: "Item reported successfully",
            item
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to report item"
        });
    }
});

// GET ALL ITEMS
router.get("/", async (req, res) => {
    try {
        const items = await Item.find()
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to load items"
        });
    }
});

// SEARCH ITEMS
router.get("/search", async (req, res) => {
    try {
        const q = req.query.q || "";

        const items = await Item.find({
            $or: [
                { itemName: { $regex: q, $options: "i" } },
                { category: { $regex: q, $options: "i" } },
                { location: { $regex: q, $options: "i" } }
            ]
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            items
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Search failed"
        });
    }
});

module.exports = router;