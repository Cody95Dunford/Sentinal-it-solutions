"use strict";

const express = require("express");
const path = require("path");
const session = require("express-session");
const helmet = require("helmet");

// Load environment variables from server/.env
require("dotenv").config({
    path: path.join(__dirname, ".env")
});

// Import API routes
const healthRoutes = require("./routes/healthRoutes");
const userRoutes = require("./routes/userRoutes");
const { connectToDatabase } = require("./config/database");
const SqlServerSessionStore = require("./config/sessionStore");

// Initialize Express
const app = express();

// ==========================
// CSP VIOLATION REPORTING
// ==========================

app.post(
    "/api/csp-report",
    express.json({
        type: ["application/csp-report", "application/json"],
        limit: "10kb"
    }),
    (req, res) => {

        const report = req.body?.["csp-report"];

        if (!report || typeof report !== "object") {
            return res.status(400).json({
                status: "error",
                message: "Invalid CSP report."
            });
        }

        console.warn("CSP Violation Detected:", {
            documentUri: String(report["document-uri"] || "").slice(0, 500),
            violatedDirective: String(report["violated-directive"] || "").slice(0, 200),
            blockedUri: String(report["blocked-uri"] || "").slice(0, 500)
        });

        return res.sendStatus(204);
    }
);

// HTTP security headers
app.use(
    helmet({
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],

                scriptSrc: ["'self'"],

                styleSrc: ["'self'"],

                imgSrc: ["'self'", "data:"],

                fontSrc: ["'self'"],

                connectSrc: [
                    "'self'",
                    "https://jsonplaceholder.typicode.com"
                ],

                objectSrc: ["'none'"],

                frameAncestors: ["'none'"],

                baseUri: ["'self'"],

                formAction: ["'self'"],

                reportUri: ["/api/csp-report"]
            }
        }
    })
);

// Ensure the session secret is configured
if (!process.env.SESSION_SECRET) {
    console.error("SESSION_SECRET is missing from the .env file.");
    process.exit(1);
}

// Create the SQL Server session store
const sessionStore = new SqlServerSessionStore();

// Determine whether the application is running in production
const isProduction = process.env.NODE_ENV === "production";

// Trust one reverse proxy when deployed behind one
if (isProduction) {
    app.set("trust proxy", 1);
}
const PORT = 3000;

// Parse incoming JSON requests
app.use(express.json({ limit: "10kb" }));

// Configure secure server-side sessions
app.use(session({
    name: "sentinel.sid",
    secret: process.env.SESSION_SECRET,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: false,
    cookie: {
        httpOnly: true,
        secure: isProduction,
        sameSite: "lax",
        maxAge: 60 * 60 * 1000
    }
}));

// Serve frontend files
app.use(express.static(path.join(__dirname, "../public")));

// Register API routes
app.use("/api", healthRoutes);
app.use("/api/users", userRoutes);

// Start application after database connection succeeds
async function startServer() {

    try {

        await connectToDatabase();

        app.listen(PORT, () => {
            console.log(
                `Sentinel IT Solutions server running on port ${PORT}`
            );
        });

    } catch (error) {

        console.error(
            "Application startup failed:",
            error.message
        );

        process.exit(1);
    }
}

// ==========================
// CENTRALIZED ERROR HANDLING
// ==========================

app.use((error, req, res, next) => {

    // Handle CSRF validation failures
    if (error.code === "EBADCSRFTOKEN") {
        return res.status(403).json({
            status: "error",
            code: "CSRF_TOKEN_INVALID",
            message: "Your security token is missing or invalid. Please refresh the page and try again."
        });
    }

    // Avoid attempting to send another response
    if (res.headersSent) {
        return next(error);
    }

    // Log unexpected server errors
    console.error("Unhandled server error:", error);

    return res.status(500).json({
        status: "error",
        message: "An unexpected server error occurred."
    });
});

startServer();