
"use strict";

const session = require("express-session");
const { sql, connectToDatabase } = require("./database");

class SqlServerSessionStore extends session.Store {

    // Retrieve an existing session
    async get(sessionId, callback) {

        try {

            const pool = await connectToDatabase();

            const result = await pool.request()
                .input(
                    "sessionId",
                    sql.NVarChar(255),
                    sessionId
                )
                .query(`
                    SELECT SessionData, ExpiresAt
                    FROM dbo.Sessions
                    WHERE SessionId = @sessionId;
                `);

            if (result.recordset.length === 0) {
                return callback(null, null);
            }

            const storedSession = result.recordset[0];

            // Check expiration
            if (new Date(storedSession.ExpiresAt) <= new Date()) {

                await this.destroy(sessionId, () => {});

                return callback(null, null);
            }

            const sessionData = JSON.parse(
                storedSession.SessionData
            );

            return callback(null, sessionData);

        } catch (error) {

            return callback(error);
        }
    }

    // Save a new session or update an existing session
    async set(sessionId, sessionData, callback) {

        try {

            const pool = await connectToDatabase();

            const expiresAt = sessionData.cookie?.expires
                ? new Date(sessionData.cookie.expires)
                : new Date(Date.now() + 60 * 60 * 1000);

            const serializedSession = JSON.stringify(sessionData);

            await pool.request()
                .input(
                    "sessionId",
                    sql.NVarChar(255),
                    sessionId
                )
                .input(
                    "sessionData",
                    sql.NVarChar(sql.MAX),
                    serializedSession
                )
                .input(
                    "expiresAt",
                    sql.DateTime2,
                    expiresAt
                )
                .query(`
                    MERGE dbo.Sessions AS target
                    USING (
                        SELECT
                            @sessionId AS SessionId,
                            @sessionData AS SessionData,
                            @expiresAt AS ExpiresAt
                    ) AS source
                    ON target.SessionId = source.SessionId

                    WHEN MATCHED THEN
                        UPDATE SET
                            SessionData = source.SessionData,
                            ExpiresAt = source.ExpiresAt

                    WHEN NOT MATCHED THEN
                        INSERT (
                            SessionId,
                            SessionData,
                            ExpiresAt
                        )
                        VALUES (
                            source.SessionId,
                            source.SessionData,
                            source.ExpiresAt
                        );
                `);

            return callback(null);

        } catch (error) {

            return callback(error);
        }
    }

    // Delete a session
    async destroy(sessionId, callback) {

        try {

            const pool = await connectToDatabase();

            await pool.request()
                .input(
                    "sessionId",
                    sql.NVarChar(255),
                    sessionId
                )
                .query(`
                    DELETE FROM dbo.Sessions
                    WHERE SessionId = @sessionId;
                `);

            return callback(null);

        } catch (error) {

            return callback(error);
        }
    }

    // Remove expired sessions
    async clearExpiredSessions() {

        try {

            const pool = await connectToDatabase();

            await pool.request().query(`
                DELETE FROM dbo.Sessions
                WHERE ExpiresAt <= SYSUTCDATETIME();
            `);

        } catch (error) {

            console.error(
                "Session cleanup error:",
                error.message
            );
        }
    }
}

module.exports = SqlServerSessionStore;
