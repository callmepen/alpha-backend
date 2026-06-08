require("dotenv").config();

const express = require("express");
const cors = require("cors");
const fs = require("fs-extra");
const path = require("path");

const app = express();

app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const SECRET = process.env.WEBHOOK_SECRET;

const DATABASE = path.join(__dirname, "donations.json");

let donations = [];

async function loadDatabase() {
    try {
        donations = await fs.readJson(DATABASE);
    } catch {
        donations = [];
    }
}

async function saveDatabase() {
    await fs.writeJson(DATABASE, donations, {
        spaces: 2
    });
}

loadDatabase();

app.get("/", (req, res) => {
    res.json({
        status: "ONLINE",
        project: "ALPHA STUDIO"
    });
});

app.post("/webhook", async (req, res) => {

    const secret = req.headers["x-secret-key"];

    if (secret !== SECRET) {
        return res.status(403).json({
            error: "Invalid Secret"
        });
    }

    const body = req.body;

    const donation = {
        id: Date.now(),
        username:
            body.username ||
            body.donator_name ||
            body.supporter_name ||
            "Unknown",

        userId:
            body.userId ||
            body.userid ||
            null,

        amount:
            Number(body.amount_raw) ||
            Number(body.amount) ||
            0,

        message:
            body.message ||
            "",

        claimed: false,
        createdAt: Date.now()
    };

    donations.push(donation);

    await saveDatabase();

    console.log("NEW DONATION");
    console.log(donation);

    res.json({
        success: true
    });
});

app.get("/donations", (req, res) => {

    const pending = donations.filter(
        d => d.claimed === false
    );

    res.json(pending);

});

app.post("/claim/:id", async (req, res) => {

    const id = Number(req.params.id);

    const donation = donations.find(
        d => d.id === id
    );

    if (!donation) {
        return res.status(404).json({
            error: "Donation Not Found"
        });
    }

    donation.claimed = true;

    await saveDatabase();

    res.json({
        success: true
    });

});

app.post("/cleanup", async (req, res) => {

    donations = donations.filter(
        d => d.claimed === false
    );

    await saveDatabase();

    res.json({
        success: true
    });

});

app.listen(PORT, () => {

    console.log(
        `ALPHA Backend Running On Port ${PORT}`
    );

});