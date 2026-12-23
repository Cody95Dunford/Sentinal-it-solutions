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

module.exports = {
    requireAuthentication
};