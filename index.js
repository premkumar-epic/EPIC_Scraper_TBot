const result = require("dotenv").config();
if (result.error) {
  console.error("Error loading .env file:", result.error);
}

console.log("Environment Variables Loaded:", {
  BOT_TOKEN: process.env.BOT_TOKEN ? "DEFINED" : "UNDEFINED",
  SUPABASE_URL: process.env.SUPABASE_URL ? "DEFINED" : "UNDEFINED",
  SUPABASE_KEY: process.env.SUPABASE_KEY ? "DEFINED" : "UNDEFINED",
});

const express = require("express");
const TelegramBot = require("node-telegram-bot-api");
const { createClient } = require("@supabase/supabase-js");

if (!process.env.SUPABASE_URL || !process.env.SUPABASE_KEY) {
  console.error("Missing Supabase configuration!");
  process.exit(1);
}

const app = express();
app.use(express.json());

// Bot (no polling, webhook mode)
const bot = new TelegramBot(process.env.BOT_TOKEN);

// Supabase
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

// Categorize links
function categorize(link) {
  if (link.includes("instagram")) return "social";
  if (link.includes("youtube")) return "video";
  if (link.includes("github")) return "code";
  if (link.includes("docs.google")) return "docs";
  return "other";
}

// Webhook route
app.post(`/bot${process.env.BOT_TOKEN}`, async (req, res) => {
  const msg = req.body.message;

  if (!msg || !msg.text) return res.sendStatus(200);

  const links = msg.text.match(/https?:\/\/[^\s]+/g);

  if (!links) return res.sendStatus(200);

  for (let link of links) {
    const category = categorize(link);

    await supabase.from("links").insert([
      { url: link, category }
    ]);
  }

  await bot.sendMessage(msg.chat.id, "✅ Link saved!");
  res.sendStatus(200);
});

app.get("/", (req, res) => {
  res.send("Bot is running 🚀");
});
console.log("KEY CHECK:", process.env.SUPABASE_KEY);

app.listen(3000, () => console.log("Server running"));