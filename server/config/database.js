
"use strict";

const sql = require("mssql/msnodesqlv8");

// Database configuration
const dbConfig = {
    driver: "msnodesqlv8",
    connectionString:
        "Driver={ODBC Driver 18 for SQL Server};" +
        "Server=CODYLAPTOP;" +
        "Database=SentinelITSolutions;" +
        "Trusted_Connection=Yes;" +
        "TrustServerCertificate=Yes;"
};

// Shared connection pool
let poolPromise = null;

async function connectToDatabase() {

    // Reuse an existing connection pool
    if (poolPromise) {
        return poolPromise;
    }

    try {

        poolPromise = new sql.ConnectionPool(dbConfig)
            .connect();

        const pool = await poolPromise;

        console.log("Successfully connected to SQL Server!");

        // Monitor connection pool errors
        pool.on("error", (error) => {
            console.error("Database pool error:", error.message);
        });

        return pool;

    } catch (error) {

        // Allow future connection attempts if initial connection fails
        poolPromise = null;

        console.error("Database connection failed:", error.message);

        throw error;
    }
}

module.exports = {
    sql,
    connectToDatabase
};
