require("dotenv").config({
    path: require("path").join(__dirname, ".env"),
});

const sql = require("mssql");
const connect = require("./db.js");
const { createClient } = require("@supabase/supabase-js");

(async () => {
    const supabase = createClient(
        process.env.SUPABASE_URL,
        process.env.SUPABASE_SERVICE_KEY
    );
    const bucket = process.env.SUPABASE_BUCKET;

    await connect();
const pool = await sql.connect(connect.config);
    const { recordset } = await pool.request().query(
        "SELECT id, storage_path, file_url FROM files WHERE id = 2"
    );
    const row = recordset[0];

    console.log("DB path:", JSON.stringify(row.storage_path));
    console.log("DB url :", row.file_url);

    const { data, error } = await supabase.storage.from(bucket).list("4");
    console.log(
        "Storage folder 4:",
        error ? error.message : data.map((f) => JSON.stringify(f.name))
    );

    const res = await fetch(row.file_url);
    console.log("fetch(file_url) status:", res.status);

    await pool.close();
})();
