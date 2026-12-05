
const sql = require("mssql");

const config = {
  server: "db85248.public.databaseasp.net",
  database: "db85248",
  user: "db85248",
  port: 1433,
  password:"Hh190190",
  options: {
    encrypt: true,
    trustServerCertificate: true,
    enableArithAbort: true,
  },
};

const poolPromise = new sql.ConnectionPool(config)
  .connect()
  .then((pool) => {
    console.log("SQL Server connected successfully");
    return pool;
  })
  .catch((err) => {
    console.error("Database connection error:", err);
    throw err;
  });

module.exports = { sql, poolPromise };
