const WebSocket = require("ws");
const http = require("http");
const fs = require("fs");
const path = require("path");

// ─── HTTP server to serve the client files ───────────────────────────────────
const httpServer = http.createServer((req, res) => {
  let filePath = path.join(__dirname, "../client", req.url === "/" ? "index.html" : req.url);
  const ext = path.extname(filePath);
  const mime = {
    ".html": "text/html",
    ".css": "text/css",
    ".js": "application/javascript",
  };

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("Not found");
      return;
    }
    res.writeHead(200, { "Content-Type": mime[ext] || "text/plain" });
    res.end(data);
  });
});

// ─── WebSocket server ─────────────────────────────────────────────────────────
const wss = new WebSocket.Server({ server: httpServer });

// AI-like smart auto-responses
const responses = {
  greetings: ["hi", "hello", "hey", "howdy", "sup", "good morning", "good evening", "good afternoon"],
  questions: ["how are you", "how do you do", "what's up", "how's it going", "you ok"],
  bye: ["bye", "goodbye", "see you", "later", "cya", "take care"],
  thanks: ["thank you", "thanks", "thx", "ty", "appreciate"],
  help: ["help", "what can you do", "capabilities", "features"],
  weather: ["weather", "temperature", "rain", "sunny", "forecast"],
  joke: ["joke", "funny", "laugh", "humor", "tell me something"],
  time: ["time", "what time", "date", "today"],
  name: ["your name", "who are you", "what are you", "are you a bot", "are you ai"],
};

const replyMap = {
  greetings: [
    "Hello there! 👋 Great to see you! How can I help you today?",
    "Hey! Welcome to the chat! What's on your mind?",
    "Hi! I'm here and ready to chat. What would you like to talk about?",
  ],
  questions: [
    "I'm doing fantastic, thanks for asking! I'm a WebSocket-powered AI assistant. 😊",
    "All systems running smoothly! I love chatting with you. What can I do for you?",
    "Pretty great! I'm powered by WebSockets so I respond in real time. Cool right?",
  ],
  bye: [
    "Goodbye! It was nice chatting with you. Come back anytime! 👋",
    "See you later! Have a wonderful day! 🌟",
    "Take care! Feel free to return whenever you'd like to chat. 😊",
  ],
  thanks: [
    "You're very welcome! 😊 Is there anything else I can help with?",
    "Happy to help anytime! That's what I'm here for. 🌟",
    "No problem at all! Ask me anything else if you'd like.",
  ],
  help: [
    "I can chat with you in real time using WebSockets! Ask me about the weather, tell me to crack a joke, or just have a conversation. 🤖",
    "I'm your real-time chat companion! Try asking me for a joke, the time, or just say hello and see what happens. 😄",
  ],
  weather: [
    "I wish I had a live weather feed, but I don't (yet!). For now — I hope it's sunny wherever you are! ☀️",
    "Weather check: 100% chance of great conversations! 🌤️ For real forecasts, try weather.com.",
  ],
  joke: [
    "Why do programmers prefer dark mode? Because light attracts bugs! 🐛😄",
    "I told my computer I needed a break... now it won't stop sending me Kit-Kat ads. 🍫",
    "Why did the WebSocket go to therapy? It had too many unresolved connections! 😂",
    "A SQL query walks into a bar, walks up to two tables and asks... 'Can I join you?' 🍺",
  ],
  time: [
    `The current date and time on the server is: **${new Date().toLocaleString()}** 🕐`,
  ],
  name: [
    "I'm ChatBot, your real-time WebSocket assistant! I'm not a full AI, but I try my best to be helpful and fun. 🤖",
    "They call me ChatBot! I live on a Node.js server and talk to you via WebSockets. Pretty cool origin story, right?",
  ],
};

const fallbackReplies = [
  "Interesting! Tell me more about that. 🤔",
  "I see! That's worth thinking about. What else is on your mind?",
  "Hmm, I'm not sure I fully understand — can you rephrase that?",
  "Good point! I'd love to explore that further. 💬",
  "That's a great topic! Unfortunately I'm just a simple WebSocket bot, but I'm enjoying the conversation. 😄",
  "I hear you! Keep going — I'm listening. 👂",
  "Noted! Is there something specific you'd like help with?",
];

function getReply(message) {
  const lower = message.toLowerCase().trim();

  for (const [key, keywords] of Object.entries(responses)) {
    if (keywords.some((kw) => lower.includes(kw))) {
      const pool = replyMap[key];
      return pool[Math.floor(Math.random() * pool.length)];
    }
  }

  return fallbackReplies[Math.floor(Math.random() * fallbackReplies.length)];
}

let clientCount = 0;

wss.on("connection", (ws) => {
  clientCount++;
  console.log(`Client connected. Total: ${clientCount}`);

  // Send welcome message
  ws.send(
    JSON.stringify({
      type: "server",
      text: "👋 Welcome! I'm your real-time chat assistant. Say anything to get started!",
      time: new Date().toLocaleTimeString(),
    })
  );

  // Broadcast updated user count
  broadcast({ type: "status", text: `${clientCount} user${clientCount > 1 ? "s" : ""} online` });

  ws.on("message", (raw) => {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      return;
    }

    const userMessage = data.text?.trim();
    if (!userMessage) return;

    console.log(`Message received: "${userMessage}"`);

    // Simulate typing delay (400–900ms)
    const delay = Math.floor(Math.random() * 500) + 400;

    // Send "typing..." indicator
    ws.send(JSON.stringify({ type: "typing" }));

    setTimeout(() => {
      const reply = getReply(userMessage);
      ws.send(
        JSON.stringify({
          type: "server",
          text: reply,
          time: new Date().toLocaleTimeString(),
        })
      );
    }, delay);
  });

  ws.on("close", () => {
    clientCount--;
    console.log(`Client disconnected. Total: ${clientCount}`);
    broadcast({ type: "status", text: `${clientCount} user${clientCount > 1 ? "s" : ""} online` });
  });

  ws.on("error", (err) => console.error("WebSocket error:", err));
});

function broadcast(data) {
  const msg = JSON.stringify(data);
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) client.send(msg);
  });
}

const PORT = 3000;
httpServer.listen(PORT, () => {
  console.log(`\n🚀 Server running at http://localhost:${PORT}`);
  console.log(`💬 WebSocket server ready`);
  console.log(`📂 Serving client from ../client/\n`);
});
