"use strict";

const express = require("express");
const path = require("path");
const session = require("express-session");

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

startServer();