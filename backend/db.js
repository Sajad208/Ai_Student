const sql = require("mssql");

const config = {
  server: "localhost",
  database: "AI_Student",
  user: "Sajad",
  port: 1434,
  password: "Hh190190",
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
};

module.exports = async function connectDB() {
  try {
    await sql.connect(config);
    console.log("SQL Server connected");
  } catch (err) {
    console.log("Database connection error:", err);
  }
};
