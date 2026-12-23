
"use strict";

const { connectToDatabase } = require("./config/database");

async function testDatabaseConnection() {
    let pool;

    try {
        pool = await connectToDatabase();

        const result = await pool.request().query(`
            SELECT
                DB_NAME() AS databaseName,
                SUSER_SNAME() AS loginName;
        `);

        console.log("Database connection test successful!");
        console.table(result.recordset);

    } catch (error) {
        console.error("Database test failed:", error.message);
        process.exitCode = 1;

    } finally {
        if (pool) {
            await pool.close();
        }
    }
}

testDatabaseConnection();
