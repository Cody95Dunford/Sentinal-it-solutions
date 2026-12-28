
"use strict";

const express = require("express");
const argon2 = require("argon2");
const { sql, connectToDatabase } = require("../config/database");
const {rateLimit} = require("express-rate-limit");
const router = express.Router();
const { csrfSync } = require("csrf-sync");
const {
    requireAuthentication,
    requireAdmin
} = require("../middleware/authmiddleware.js");

// Protect login endpoint against brute-force attacks
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    limit: 5,                 // Maximum 5 attempts
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
        status: "error",
        message: "Too many login attempts. Please try again in 15 minutes."
    }
});

// Configure CSRF protection
const {
    generateToken,
    csrfSynchronisedProtection
} = csrfSync();

// Generate a CSRF token for the current session
router.get("/csrf-token", (req, res) => {
    return res.status(200).json({
        status: "success",
        csrfToken: generateToken(req)
    });
});

// POST /api/users/register
router.post("/register", csrfSynchronisedProtection, async (req, res) => {
    try {
        // Extract submitted information
        const { username, email, password } = req.body;

        // Validate required fields
        if (
            typeof username !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                status: "error",
                message: "All fields are required."
            });
        }

        // Normalize username and email
        const cleanUsername = username.trim();
        const cleanEmail = email.trim().toLowerCase();

        // Validate username
        if (!/^[a-zA-Z0-9_]{3,50}$/.test(cleanUsername)) {
            return res.status(400).json({
                status: "error",
                message: "Username must be 3-50 characters and contain only letters, numbers, and underscores."
            });
        }

        // Validate email
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            cleanEmail.length > 255 ||
            !emailRegex.test(cleanEmail)
        ) {
            return res.status(400).json({
                status: "error",
                message: "Please provide a valid email address."
            });
        }

        // Validate password
        const passwordValid =
            password.length >= 12 &&
            password.length <= 128 &&
            /[A-Z]/.test(password) &&
            /[a-z]/.test(password) &&
            /[0-9]/.test(password) &&
            /[^A-Za-z0-9]/.test(password);

        if (!passwordValid) {
            return res.status(400).json({
                status: "error",
                message: "Password must be 12-128 characters and include uppercase, lowercase, number, and special characters."
            });
        }

        // Hash password using Argon2id
        const passwordHash = await argon2.hash(password, {
            type: argon2.argon2id
        });

        // Connect to SQL Server
        const pool = await connectToDatabase();

        // Insert user using parameterized SQL
        const result = await pool.request()
            .input("username", sql.NVarChar(50), cleanUsername)
            .input("email", sql.NVarChar(255), cleanEmail)
            .input("passwordHash", sql.NVarChar(255), passwordHash)
            .query(`
                INSERT INTO Users (Username, Email, PasswordHash)
                OUTPUT INSERTED.UserId
                VALUES (@username, @email, @passwordHash);
            `);

        // Return successful response
        return res.status(201).json({
            status: "success",
            message: "Account created successfully.",
            userId: result.recordset[0].UserId
        });

    } catch (error) {
        // Handle duplicate username or email
        const errorNumber =
            error.number || error.originalError?.info?.number;

        if (errorNumber === 2601 || errorNumber === 2627) {
            return res.status(409).json({
                status: "error",
                message: "Username or email address is already registered."
            });
        }

        console.error("Registration error:", error.message);

        return res.status(500).json({
            status: "error",
            message: "Unable to create account. Please try again."
        });
    }
});


// POST /api/users/login
router.post("/login", csrfSynchronisedProtection, loginLimiter,  async (req, res) => {
    try {
        const { identifier, password } = req.body;

        // Validate incoming data types
        if (
            typeof identifier !== "string" ||
            typeof password !== "string"
        ) {
            return res.status(400).json({
                status: "error",
                message: "Username/email and password are required."
            });
        }

        const cleanIdentifier = identifier.trim();

        if (
            cleanIdentifier.length === 0 ||
            cleanIdentifier.length > 255 ||
            password.length === 0 ||
            password.length > 128
        ) {
            return res.status(400).json({
                status: "error",
                message: "Username/email and password are required."
            });
        }

        // Get the shared database connection pool
        const pool = await connectToDatabase();

        // Find the account by username or email
        const result = await pool.request()
            .input(
                "username",
                sql.NVarChar(255),
                cleanIdentifier
            )
            .input(
                "email",
                sql.NVarChar(255),
                cleanIdentifier.toLowerCase()
            )
            .query(`
                SELECT
                    UserId,
                    Username,
                    Email,
                    PasswordHash,
                    IsActive,
                    Role
                FROM dbo.Users
                WHERE Username = @username OR Email = @email;
            `);

        const user = result.recordset[0];

        // Use the same response for unknown users and wrong passwords
        if (!user || !user.IsActive) {
            return res.status(401).json({
                status: "error",
                message: "Invalid username/email or password."
            });
        }

        // Verify the submitted password against the stored hash
        const passwordMatches = await argon2.verify(
            user.PasswordHash,
            password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                status: "error",
                message: "Invalid username/email or password."
            });
        }

        // Regenerate the session ID after successful authentication
        req.session.regenerate((error) => {

            if (error) {
                console.error("Session regeneration error:", error.message);

                return res.status(500).json({
                    status: "error",
                    message: "Unable to complete login."
                });
            }

            // Store authenticated user information in the session
            req.session.user = {
                userId: user.UserId,
                username: user.Username,
                email: user.Email,
                role: user.Role
            };

            // Save the session to SQL Server before responding
            req.session.save((saveError) => {

                if (saveError) {
                    console.error("Session save error:", saveError.message);

                    return res.status(500).json({
                        status: "error",
                        message: "Unable to complete login."
                    });
                }

                return res.status(200).json({
                    status: "success",
                    message: "Login successful.",
                    user: {
                        userId: user.UserId,
                        username: user.Username,
                        email: user.Email,
                        role: user.Role
                    }
                });
            });
        });

    } catch (error) {

        console.error("Login error:", error.message);

        return res.status(500).json({
            status: "error",
            message: "Unable to process login. Please try again."
        });
    }
});

// Check whether the current user is authenticated
router.get("/me", (req, res) => {

    if (!req.session.user) {

        return res.status(401).json({
            status: "error",
            message: "You are not authenticated."
        });

    }

    return res.status(200).json({
        status: "success",
        user: {
            userId: req.session.user.userId,
            username: req.session.user.username,
            email: req.session.user.email,
            role: req.session.user.role
        }
    });

});

// Log out the current user
router.post("/logout", csrfSynchronisedProtection, (req, res) => {

    req.session.destroy((error) => {

        if (error) {

            console.error("Session destruction error:", error.message);

            return res.status(500).json({
                status: "error",
                message: "Unable to log out."
            });

        }

        // Clear the browser's session cookie
        res.clearCookie("sentinel.sid", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.status(200).json({
            status: "success",
            message: "You have successfully logged out."
        });

    });

});

// Protected endpoint: retrieve current user information
router.get("/profile", requireAuthentication, async (req, res) => {

    try {

        const pool = await connectToDatabase();

        const result = await pool.request()
            .input("userId", sql.Int, req.session.user.userId)
            .query(`
                SELECT
                    UserId,
                    Username,
                    Email,
                    CreatedAt
                FROM dbo.Users
                WHERE UserId = @userId
                  AND IsActive = 1;
            `);

        if (result.recordset.length === 0) {

            return res.status(404).json({
                status: "error",
                message: "User account not found."
            });

        }

        const user = result.recordset[0];

        return res.status(200).json({
            status: "success",
            user: {
                userId: user.UserId,
                username: user.Username,
                email: user.Email,
                createdAt: user.CreatedAt
            }
        });

    } catch (error) {

        console.error("Profile retrieval error:", error.message);

        return res.status(500).json({
            status: "error",
            message: "Unable to retrieve user profile."
        });

    }

});

// Administrator-only test endpoint
router.get("/admin-test", requireAdmin, (req, res) => {

    return res.status(200).json({
        status: "success",
        message: "Administrator access granted."
    });

});

// Get all users with pagination (administrator only)
router.get("/admin/users", requireAdmin, async (req, res) => {
    try {
        // Read pagination parameters
        const page = Number.parseInt(req.query.page, 10) || 1;
        const limit = Number.parseInt(req.query.limit, 10) || 10;

        // Validate pagination parameters
        if (
            !Number.isInteger(page) ||
            !Number.isInteger(limit) ||
            page < 1 ||
            limit < 1 ||
            limit > 100
        ) {
            return res.status(400).json({
                status: "error",
                message: "Invalid pagination parameters."
            });
        }

        // Calculate SQL offset
        const offset = (page - 1) * limit;

        const pool = await connectToDatabase();

        // Get total number of users
        const countResult = await pool.request().query(`
            SELECT COUNT(*) AS totalUsers
            FROM dbo.Users;
        `);

        const totalUsers = countResult.recordset[0].totalUsers;
        const totalPages = Math.ceil(totalUsers / limit);

        // Retrieve requested page
        const result = await pool.request()
            .input("offset", sql.Int, offset)
            .input("limit", sql.Int, limit)
            .query(`
                SELECT
                    UserId,
                    Username,
                    Email,
                    Role,
                    CreatedAt,
                    IsActive
                FROM dbo.Users
                ORDER BY CreatedAt DESC, UserId DESC
                OFFSET @offset ROWS
                FETCH NEXT @limit ROWS ONLY;
            `);

        return res.status(200).json({
            status: "success",
            pagination: {
                currentPage: page,
                usersPerPage: limit,
                totalUsers,
                totalPages
            },
            users: result.recordset
        });

    } catch (error) {
        console.error("Admin user list error:", error);

        return res.status(500).json({
            status: "error",
            message: "Unable to retrieve users."
        });
    }
});

module.exports = router;
