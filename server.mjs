import bodyParser from "body-parser";
import pg from "pg";
import { nanoid } from "nanoid";
import express from "express";
import path from "path";
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const port = 3000;

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(process.cwd(), "public")));

const db = new pg.Client({
    user: process.env.USER,
    host: process.env.HOST,
    database: process.env.DATABASE,
    password: process.env.PASSWORD,
    port: process.env.PORT,
});

db.connect();

let shortened_url;

app.get("/",(req,res) => {
    res.render("home.ejs",{message : shortened_url});
});

app.post("/submit",async(req,res)=>
{
    const Original_url = req.body.url;
    console.log(Original_url);
    if(!Original_url)
    {
        return res.status(400).redirect("/");
    }

    const New_url = nanoid(10);
    try
    {
        const result = await db.query("select * from url_list where short_url = $1",[New_url,]);
        if(result.rows.length > 0)
        {
            res.json("this short_url already exists");
        }else
        {
            await db.query("insert into url_list(original_url,short_url) values($1,$2)",[Original_url,New_url,]);
            shortened_url = New_url;
            res.redirect("/");
        }
    }catch(err)
    {
        console.log(err);
    }
});


app.get("/:new_url", async (req, res) => {
    const newUrl = req.params.new_url;
    console.log('Looking up short URL:', newUrl);

    try {
        const result = await db.query(
            "SELECT original_url FROM url_list WHERE short_url = $1",
            [newUrl]
        );

        if (result.rows.length === 0) {
            console.log('URL not found:', newUrl);
            return res.status(404).json({ error: "Short URL not found" });
        }

        const originalUrl = result.rows[0].original_url;
        try{
            await db.query("insert into url_log(short_id) values($1)",[newUrl,]);
            console.log("log is updated");
        }catch(err)
        {
            console.log(err);
        }
        console.log('Redirecting to:', originalUrl);
        return res.redirect(301, originalUrl);

    } catch (err) {
        console.error('Database error:', err);
        return res.status(500).json({ error: "Server error" });
    }
});


app.listen(port,()=>{
    console.log(`server is running on http://localhost:${port}`);
});