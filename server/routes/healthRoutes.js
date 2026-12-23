
"use strict";

// ==========================
// HEALTH API ROUTES
// ==========================

const express = require("express");

const router = express.Router();

// GET /api/health
router.get("/health", (req, res) => {

    res.status(200).json({
        status: "success",
        message: "Sentinel IT Solutions backend is running!"
    });

});

module.exports = router;




