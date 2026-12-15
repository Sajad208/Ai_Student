require("dotenv").config({
    path: require("path").join(__dirname, ".env"),
    override: true,
});
const { createClient } = require("@supabase/supabase-js");

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_KEY;
const bucket = process.env.SUPABASE_BUCKET;

console.log("URL:", JSON.stringify(url));
console.log("BUCKET:", JSON.stringify(bucket));
console.log("KEY prefix:", key ? key.slice(0, 10) : "MISSING");

(async () => {
    const supabase = createClient(url, key);

    // 1) Can we reach Storage and see the buckets?
    const list = await supabase.storage.listBuckets();
    console.log(
        "listBuckets:",
        list.error
            ? `ERROR: ${list.error.message} (status ${list.error.statusCode})`
            : list.data.map((b) => b.name)
    );

    // 2) Can we upload a tiny test file?
    const path = `test/${Date.now()}.txt`;
    const up = await supabase.storage
        .from(bucket)
        .upload(path, Buffer.from("hello"), { contentType: "text/plain" });

    console.log(
        "upload:",
        up.error ? `ERROR: ${up.error.message} (status ${up.error.statusCode})` : "OK"
    );

    // 3) Clean up the test file
    if (!up.error) {
        await supabase.storage.from(bucket).remove([up.data.path]);
        console.log("test file removed");
    }
})();
