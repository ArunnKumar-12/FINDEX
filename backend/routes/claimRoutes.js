const express = require("express");
const Claim = require("../models/Claim");
const Item = require("../models/Item");
const User = require("../models/User");
const { verifyToken, verifyAdmin } = require("../middleware/authMiddleware");

const router = express.Router();

// SUBMIT CLAIM
router.post("/submit", verifyToken, async (req, res) => {
    try {
        const { item, description } = req.body;

        if (!item || !description) {
            return res.status(400).json({
                success: false,
                message: "Item and description are required"
            });
        }

        const foundItem = await Item.findById(item);

        if (!foundItem) {
            return res.status(404).json({
                success: false,
                message: "Item not found"
            });
        }

        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const claim = await Claim.create({
            item,
            claimantName: user.name,
            claimantEmail: user.email,
            description
        });

        res.status(201).json({
            success: true,
            message: "Claim submitted successfully",
            claim
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Claim submission failed"
        });
    }
});

// ADMIN: VIEW ALL CLAIMS
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const claims = await Claim.find()
            .populate("item")
            .sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            claims
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to load claims"
        });
    }
});

// ADMIN: APPROVE OR REJECT
router.patch("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                success: false,
                message: "Invalid claim status"
            });
        }

        const claim = await Claim.findByIdAndUpdate(
            req.params.id,
            { status },
            { new: true }
        );

        if (!claim) {
            return res.status(404).json({
                success: false,
                message: "Claim not found"
            });
        }

        res.status(200).json({
            success: true,
            message: `Claim ${status.toLowerCase()}`,
            claim
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to update claim"
        });
    }
});

// STUDENT: TRACK MY CLAIMS
router.get("/my-claims", verifyToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.id);

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }

        const claims = await Claim.find({
            claimantEmail: user.email
        }).populate("item").sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            claims
        });

    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Unable to track claims"
        });
    }
});

module.exports = router;