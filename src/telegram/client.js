const fs = require("fs");
const path = require("path");
const fetch = require("node-fetch");
const FormData = require("form-data");
const config = require("../config");

function ensureTelegramConfig() {
  if (!config.telegramBotToken || !config.telegramChatId) {
    throw new Error("Missing TELEGRAM_BOT_TOKEN or TELEGRAM_CHAT_ID in .env");
  }
}

async function callTelegram(method, body, isMultipart = false) {
  ensureTelegramConfig();
  const url = `https://api.telegram.org/bot${config.telegramBotToken}/${method}`;
  const response = await fetch(url, {
    method: "POST",
    body,
    headers: isMultipart ? body.getHeaders() : { "Content-Type": "application/json" }
  });

  const data = await response.json();
  if (!response.ok || !data.ok) {
    throw new Error(`Telegram ${method} failed: ${JSON.stringify(data)}`);
  }
  return data.result;
}

async function sendMessage(text, buttonLabel, buttonUrl) {
  const payload = {
    chat_id: config.telegramChatId,
    text,
    parse_mode: "Markdown",
    reply_markup: {
      inline_keyboard: [[{ text: buttonLabel, url: buttonUrl }]]
    }
  };
  return callTelegram("sendMessage", JSON.stringify(payload), false);
}

async function sendDocument(filePath, caption = "") {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found for Telegram upload: ${filePath}`);
  }
  const form = new FormData();
  form.append("chat_id", config.telegramChatId);
  if (caption) form.append("caption", caption);
  form.append("document", fs.createReadStream(filePath), path.basename(filePath));

  const result = await callTelegram("sendDocument", form, true);
  return result.document.file_id;
}

async function sendPhoto(filePath, caption = "") {
  if (!fs.existsSync(filePath)) {
    throw new Error(`File not found for Telegram upload: ${filePath}`);
  }
  const form = new FormData();
  form.append("chat_id", config.telegramChatId);
  if (caption) form.append("caption", caption);
  form.append("photo", fs.createReadStream(filePath), path.basename(filePath));

  const result = await callTelegram("sendPhoto", form, true);
  return result.photo[result.photo.length - 1].file_id;
}

module.exports = {
  sendMessage,
  sendDocument,
  sendPhoto
};
