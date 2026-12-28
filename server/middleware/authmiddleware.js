"use strict";

// Require an authenticated session
function requireAuthentication(req, res, next) {

    // Check whether an authenticated user exists
    if (!req.session || !req.session.user) {

        return res.status(401).json({
            status: "error",
            message: "Authentication required."
        });

    }

    // User is authenticated; continue to the requested route
    next();

}

// Require administrator privileges
function requireAdmin(req, res, next) {

    // Confirm the user is authenticated
    if (!req.session || !req.session.user) {

        return res.status(401).json({
            status: "error",
            message: "Authentication required."
        });

    }

    // Check the user's role
    if (req.session.user.role !== "admin") {

        return res.status(403).json({
            status: "error",
            message: "Administrator privileges required."
        });

    }

    // User is an administrator
    next();

}

module.exports = {
    requireAuthentication,
    requireAdmin
};