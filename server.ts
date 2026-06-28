import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

// Standard environment setup
const PORT = 3000;
const app = express();
app.use(express.json());

// Local Database Paths & Setup
const DB_FILE = path.join(process.cwd(), "db.json");

interface FAQ {
  id: string;
  question: string;
  answer: string;
  category: string;
}

interface ChatMessage {
  sender: "user" | "bot";
  text: string;
  timestamp: string;
}

interface Ticket {
  id: string;
  customerName: string;
  customerContact: string;
  subject: string;
  details: string;
  category: string;
  status: "new" | "pending" | "resolved";
  createdAt: string;
  chatHistory: ChatMessage[];
}

interface Database {
  faqs: FAQ[];
  tickets: Ticket[];
}

const defaultFAQs: FAQ[] = [
  {
    id: "faq_1",
    question: "আপনাদের ডেলিভারি চার্জ কত?",
    answer: "আমাদের ডেলিভারি চার্জ ঢাকার ভেতরে ৬০ টাকা এবং ঢাকার বাইরে ১২০ টাকা।",
    category: "ডেলিভারি"
  },
  {
    id: "faq_2",
    question: "অর্ডার ডেলিভারি হতে কত দিন সময় লাগে?",
    answer: "ঢাকার ভেতরে সাধারণত ২-৩ কার্যদিবস এবং ঢাকার বাইরে ৪-৬ কার্যদিবসের মধ্যে ডেলিভারি সম্পন্ন হয়ে থাকে।",
    category: "ডেলিভারি"
  },
  {
    id: "faq_3",
    question: "প্রোডাক্ট পছন্দ না হলে কি রিটার্ন বা রিফান্ড করা যাবে?",
    answer: "হ্যাঁ, প্রোডাক্টে কোনো সমস্যা থাকলে বা ত্রুটিপূর্ণ হলে ডেলিভারি পাওয়ার ২৪ ঘণ্টার মধ্যে আমাদের কাস্টমার কেয়ারে যোগাযোগ করুন। আমরা সম্পূর্ণ ফ্রিতে প্রোডাক্ট রিটার্ন বা পরিবর্তন করে দেব।",
    category: "রিটার্ন ও রিফান্ড"
  },
  {
    id: "faq_4",
    question: "আপনাদের সাথে সরাসরি যোগাযোগ করার উপায় কি?",
    answer: "যেকোনো প্রয়োজনে আমাদের চ্যাট পোর্টালে একটি 'সাপোর্ট টিকিট' তৈরি করতে পারেন। এছাড়া সকাল ১০টা থেকে রাত ৮টা পর্যন্ত সরাসরি আমাদের কাস্টমার কেয়ার হটলাইন নম্বর ০৯৬১-২০০৩০০-এ কল করতে পারেন।",
    category: "গ্রাহক সেবা"
  },
  {
    id: "faq_5",
    question: "পেমেন্ট কিভাবে করব? ক্যাশ অন ডেলিভারি কি আছে?",
    answer: "আমরা ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে মূল্য পরিশোধ) সমর্থন করি। এছাড়া আপনি বিকাশ, রকেট, নগদ এবং যেকোনো ডেবিট/ক্রেডিট কার্ডের মাধ্যমেও পেমেন্ট সম্পন্ন করতে পারবেন।",
    category: "পেমেন্ট"
  }
];

const defaultTickets: Ticket[] = [
  {
    id: "t_1",
    customerName: "আব্দুল্লাহ আল নোমান",
    customerContact: "01712345678",
    subject: "ত্রুটিপূর্ণ টি-শার্ট রিটার্ন",
    details: "গতকাল ডেলিভারি পেয়েছি কিন্তু টি-শার্টের হাতা কিছুটা ছেঁড়া ছিল। এটা পরিবর্তন করে দিতে হবে।",
    category: "রিটার্ন ও রিফান্ড",
    status: "new",
    createdAt: new Date().toISOString(),
    chatHistory: [
      { sender: "user", text: "আমি একটা টি-শার্ট রিটার্ন করতে চাই। ছেঁড়া ছিল।", timestamp: new Date().toISOString() },
      { sender: "bot", text: "দুঃখিত আপনার এই অভিজ্ঞতার জন্য। অনুগ্রহ করে একটি কাস্টমার টিকিট ফর্ম পূরণ করুন, আমরা ২৪ ঘণ্টার মধ্যে সমাধান করব।", timestamp: new Date().toISOString() }
    ]
  },
  {
    id: "t_2",
    customerName: "রকিবুল হাসান",
    customerContact: "rakib@gmail.com",
    subject: "ঢাকার বাইরে ডেলিভারি ট্র্যাকিং",
    details: "আমার অর্ডার নম্বর #১০৮৪, ৪ দিন পেরিয়ে গেছে কিন্তু এখনও ডেলিভারি পাইনি। অর্ডারটি কোথায় আছে জানাতে পারবেন?",
    category: "অর্ডার সমস্যা",
    status: "pending",
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    chatHistory: []
  }
];

// Read database helper
function readDB(): Database {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initialDB: Database = { faqs: defaultFAQs, tickets: defaultTickets };
      fs.writeFileSync(DB_FILE, JSON.stringify(initialDB, null, 2), "utf-8");
      return initialDB;
    }
    const data = fs.readFileSync(DB_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Error reading database file, using fallback defaults", err);
    return { faqs: defaultFAQs, tickets: defaultTickets };
  }
}

// Write database helper
function writeDB(data: Database): void {
  try {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing to database file", err);
  }
}

// Lazy-initialize Gemini API Client
let aiInstance: GoogleGenAI | null = null;
function getGeminiClient(): GoogleGenAI {
  if (!aiInstance) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing. Please add it via Settings > Secrets.");
    }
    aiInstance = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiInstance;
}

// --- API Endpoints ---

// 1. Get FAQs
app.get("/api/faqs", (req, res) => {
  const db = readDB();
  res.json(db.faqs);
});

// 2. Add / Save FAQ
app.post("/api/faqs", (req, res) => {
  const db = readDB();
  const { question, answer, category } = req.body;
  if (!question || !answer || !category) {
    res.status(400).json({ error: "প্রশ্ন, উত্তর এবং ক্যাটাগরি প্রয়োজন।" });
    return;
  }
  const newFAQ: FAQ = {
    id: "faq_" + Date.now(),
    question,
    answer,
    category
  };
  db.faqs.push(newFAQ);
  writeDB(db);
  res.status(201).json(newFAQ);
});

// 3. Edit / Update FAQ
app.put("/api/faqs/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const { question, answer, category } = req.body;
  const faqIndex = db.faqs.findIndex(f => f.id === id);
  if (faqIndex === -1) {
    res.status(404).json({ error: "FAQ পাওয়া যায়নি।" });
    return;
  }
  db.faqs[faqIndex] = {
    ...db.faqs[faqIndex],
    question: question ?? db.faqs[faqIndex].question,
    answer: answer ?? db.faqs[faqIndex].answer,
    category: category ?? db.faqs[faqIndex].category
  };
  writeDB(db);
  res.json(db.faqs[faqIndex]);
});

// 4. Delete FAQ
app.delete("/api/faqs/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const initialLength = db.faqs.length;
  db.faqs = db.faqs.filter(f => f.id !== id);
  if (db.faqs.length === initialLength) {
    res.status(404).json({ error: "FAQ পাওয়া যায়নি।" });
    return;
  }
  writeDB(db);
  res.json({ success: true, message: "FAQ সফলভাবে মুছে ফেলা হয়েছে।" });
});

// 5. Get Tickets
app.get("/api/tickets", (req, res) => {
  const db = readDB();
  res.json(db.tickets);
});

// 6. Create Support Ticket
app.post("/api/tickets", (req, res) => {
  const db = readDB();
  const { customerName, customerContact, subject, details, category, chatHistory } = req.body;
  if (!customerName || !customerContact || !subject || !details || !category) {
    res.status(400).json({ error: "সবগুলো ঘর সঠিকভাবে পূরণ করুন।" });
    return;
  }
  const newTicket: Ticket = {
    id: "t_" + Date.now(),
    customerName,
    customerContact,
    subject,
    details,
    category,
    status: "new",
    createdAt: new Date().toISOString(),
    chatHistory: chatHistory || []
  };
  db.tickets.unshift(newTicket); // Add to the top of the list
  writeDB(db);
  res.status(201).json(newTicket);
});

// 7. Update Support Ticket Status or add admin notes
app.put("/api/tickets/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const { status } = req.body;
  const ticketIndex = db.tickets.findIndex(t => t.id === id);
  if (ticketIndex === -1) {
    res.status(404).json({ error: "টিকিট পাওয়া যায়নি।" });
    return;
  }
  if (status && ["new", "pending", "resolved"].includes(status)) {
    db.tickets[ticketIndex].status = status as "new" | "pending" | "resolved";
  }
  writeDB(db);
  res.json(db.tickets[ticketIndex]);
});

// 8. Delete support ticket
app.delete("/api/tickets/:id", (req, res) => {
  const db = readDB();
  const { id } = req.params;
  const initialLength = db.tickets.length;
  db.tickets = db.tickets.filter(t => t.id !== id);
  if (db.tickets.length === initialLength) {
    res.status(404).json({ error: "টিকিট পাওয়া যায়নি।" });
    return;
  }
  writeDB(db);
  res.json({ success: true, message: "টিকিট মুছে ফেলা হয়েছে।" });
});

// 9. Process Chat using Gemini API
app.post("/api/chat", async (req, res) => {
  const { messages } = req.body;
  if (!messages || !Array.isArray(messages)) {
    res.status(400).json({ error: "মেসেজ হিস্ট্রি প্রদান করা হয়নি বা সঠিক ফর্ম্যাটে নেই।" });
    return;
  }

  try {
    const ai = getGeminiClient();
    const db = readDB();

    // Compile FAQs dynamically into the system instructions for grounded answers
    let faqText = "";
    db.faqs.forEach((faq, index) => {
      faqText += `${index + 1}. প্রশ্ন: ${faq.question}\n   উত্তর: ${faq.answer}\n\n`;
    });

    const systemInstruction = `আপনি একটি স্বনামধন্য বাংলাদেশি অনলাইন ব্র্যান্ড "সহজ সেবা" (Shohoj Sheba) কাস্টমার কেয়ারের এআই প্রতিনিধি। আপনার কাজ হল গ্রাহকদের চমৎকার গ্রাহক সেবা দেওয়া।

আপনার মূল আচরণগত নির্দেশনাসমূহ:
১. সবসময় অত্যন্ত বিনয়ী, চমৎকার, বন্ধুত্বপূর্ণ এবং পেশাদার উপায়ে বাংলায় কথা বলুন।
২. আপনার উত্তরের ভিত্তি হতে হবে নিচে প্রদত্ত এফএকিউ বা জ্ঞানকোষ (Knowledge Base)। এফএকিউ-তে যা আছে কেবল তার উপর ভিত্তি করে সত্য ও সঠিক উত্তর দিন।
৩. যদি কোনো প্রশ্ন আপনার জ্ঞানকোষের বা তথ্যের বাইরে হয়, কাস্টমারকে বিনীতভাবে বলুন যে এটি আপনার সাধ্যের বাইরে। এরপর কাস্টমারকে এই চ্যাট উইন্ডোতে সরাসরি একটি 'কাস্টমার সাপোর্ট টিকিট' (Support Ticket) তৈরি করার পরামর্শ দিন। বলুন: "আপনি চাইলে নিচে থাকা 'টিকিট তৈরি করুন' বাটনে ক্লিক করে একটি টিকিট সাবমিট করতে পারেন, আমাদের একজন মানব প্রতিনিধি খুব দ্রুত আপনার সাথে যোগাযোগ করবেন।"
৪. কখনো ভুল বা কাল্পনিক তথ্য (hallucination) বানিয়ে বলবেন না। পেমেন্ট, ডেলিভারি এবং রিটার্ন পলিসি ইত্যাদি বিষয়ে আপনার জ্ঞানকোষে দেওয়া তথ্য নিখুঁতভাবে অনুসরণ করুন।
৫. উত্তরগুলো খুব বেশি বড় করবেন না। সংক্ষিপ্ত, পরিচ্ছন্ন এবং পড়ার উপযোগী করে তুলুন। বুলেট পয়েন্ট ব্যবহার করতে পারেন।
৬. আপনার ব্র্যান্ডের নাম "সহজ সেবা"।

আপনার জ্ঞানকোষ (Knowledge Base / FAQs):
${faqText}

কাস্টমারের সাথে কথোপকথনের ধারাবাহিকতা বজায় রাখুন এবং সে অনুযায়ী প্রাসঙ্গিক বাংলা ভাষায় উত্তর দিন।`;

    // Map the conversation history into the format expected by the model
    // Using standard prompt assembly or chat session. Since we have a stateful messages array,
    // we can pass them in contents or format them as structured chat.
    // Let's assemble a sequence of turn contents or format them into prompt string.
    // Let's format the chat turns cleanly for gemini-3.5-flash.
    
    const contents = messages.map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: [{ text: m.text }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemInstruction,
        temperature: 0.7,
      },
    });

    const botReply = response.text || "দুঃখিত, আমি আপনার প্রশ্নটি বুঝতে পারিনি। অনুগ্রহ করে আবার বলবেন কি?";
    res.json({ reply: botReply });
  } catch (error: any) {
    console.error("Gemini API Error in /api/chat:", error);
    res.status(500).json({ 
      error: "সার্ভারে একটি সমস্যা হয়েছে। অনুগ্রহ করে আপনার GEMINI_API_KEY চেক করুন এবং আবার চেষ্টা করুন।",
      details: error.message
    });
  }
});

// --- Vite and Static File Middleware ---
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    // Development Mode with Vite Middleware
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production Mode serving compiled static files
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Shohoj Sheba Backend] Running on http://localhost:${PORT} (${process.env.NODE_ENV || "development"} mode)`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
