import React, { useState, useEffect, useRef } from "react";
import { 
  Send, Bot, User, Plus, Trash2, Edit, CheckCircle, Clock, 
  AlertCircle, Filter, Search, LayoutDashboard, MessageSquare, 
  BookOpen, RefreshCw, FileText, Check, ChevronDown, ChevronUp, X, Sparkles, HelpCircle
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

// Types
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

export default function App() {
  // Navigation State: "customer" | "admin"
  const [activeTab, setActiveTab] = useState<"customer" | "admin">("customer");

  // Admin Sub-tab: "tickets" | "faqs"
  const [adminSubTab, setAdminSubTab] = useState<"tickets" | "faqs">("tickets");

  // Server Data States
  const [faqs, setFaqs] = useState<FAQ[]>([]);
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Trigger state to re-fetch data
  const [refreshCounter, setRefreshCounter] = useState<number>(0);

  // --- Customer Chat States ---
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([
    {
      sender: "bot",
      text: "আসসালামু আলাইকুম! আমি 'সহজ সেবা'-র এআই কাস্টমার অ্যাসিস্ট্যান্ট। ডেলিভারি, চার্জ, রিফান্ড বা যেকোনো সমস্যা সম্পর্কে আমাকে বাংলায় জিজ্ঞেস করতে পারেন।",
      timestamp: new Date().toISOString()
    }
  ]);
  const [inputMessage, setInputMessage] = useState<string>("");
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // --- Ticket Form States (Customer Side) ---
  const [showTicketModal, setShowTicketModal] = useState<boolean>(false);
  const [ticketName, setTicketName] = useState<string>("");
  const [ticketContact, setTicketContact] = useState<string>("");
  const [ticketCategory, setTicketCategory] = useState<string>("অর্ডার সমস্যা");
  const [ticketSubject, setTicketSubject] = useState<string>("");
  const [ticketDetails, setTicketDetails] = useState<string>("");
  const [ticketSubmitLoading, setTicketSubmitLoading] = useState<boolean>(false);
  const [ticketSuccessMsg, setTicketSuccessMsg] = useState<string | null>(null);

  // --- FAQ Form States (Admin Side) ---
  const [showFAQForm, setShowFAQForm] = useState<boolean>(false);
  const [editingFAQ, setEditingFAQ] = useState<FAQ | null>(null);
  const [faqQuestion, setFaqQuestion] = useState<string>("");
  const [faqAnswer, setFaqAnswer] = useState<string>("");
  const [faqCategory, setFaqCategory] = useState<string>("সাধারণ");

  // --- Admin Ticket Filter States ---
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [ticketSearchQuery, setTicketSearchQuery] = useState<string>("");
  const [ticketStatusFilter, setTicketStatusFilter] = useState<string>("all");
  const [ticketCategoryFilter, setTicketCategoryFilter] = useState<string>("all");

  // --- Accordion State (FAQ Browsing) ---
  const [openFAQIndex, setOpenFAQIndex] = useState<string | null>(null);
  const [faqSearchQuery, setFaqSearchQuery] = useState<string>("");

  // Fetch FAQ & Tickets
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [faqsRes, ticketsRes] = await Promise.all([
          fetch("/api/faqs"),
          fetch("/api/tickets")
        ]);

        if (!faqsRes.ok || !ticketsRes.ok) {
          throw new Error("সার্ভার থেকে ডেটা লোড করতে ব্যর্থ হয়েছে।");
        }

        const faqsData = await faqsRes.json();
        const ticketsData = await ticketsRes.json();

        setFaqs(faqsData);
        setTickets(ticketsData);
        setError(null);
      } catch (err: any) {
        console.error("Fetch error:", err);
        setError(err.message || "একটি ত্রুটি ঘটেছে।");
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, [refreshCounter]);

  // Scroll to bottom of chat
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chatMessages, chatLoading]);

  // Handle Send Chat
  const handleSendChat = async (textToSend?: string) => {
    const text = textToSend !== undefined ? textToSend : inputMessage;
    if (!text.trim()) return;

    if (textToSend === undefined) {
      setInputMessage("");
    }

    const newUserMessage: ChatMessage = {
      sender: "user",
      text: text,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...chatMessages, newUserMessage];
    setChatMessages(updatedMessages);
    setChatLoading(true);
    setChatError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || "এআই প্রতিক্রিয়া তৈরি করতে ব্যর্থ হয়েছে।");
      }

      const data = await res.json();
      setChatMessages(prev => [
        ...prev,
        {
          sender: "bot",
          text: data.reply,
          timestamp: new Date().toISOString()
        }
      ]);
    } catch (err: any) {
      console.error("Chat error:", err);
      setChatError(err.message || "চ্যাটে নেটওয়ার্ক সমস্যা হয়েছে। অনুগ্রহ করে আবার চেষ্টা করুন।");
    } finally {
      setChatLoading(false);
    }
  };

  // Handle Support Ticket Submit (Customer side)
  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketName || !ticketContact || !ticketSubject || !ticketDetails) {
      alert("অনুগ্রহ করে সবগুলো ঘর পূরণ করুন।");
      return;
    }

    setTicketSubmitLoading(true);
    try {
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: ticketName,
          customerContact: ticketContact,
          category: ticketCategory,
          subject: ticketSubject,
          details: ticketDetails,
          chatHistory: chatMessages // Capture current chat context for the support agent!
        })
      });

      if (!res.ok) {
        throw new Error("সাপোর্ট টিকিট তৈরি করা যায়নি।");
      }

      setTicketSuccessMsg("আপনার সাপোর্ট টিকিটটি সফলভাবে সাবমিট করা হয়েছে! টিকিট আইডি ও আপডেট শিগগিরই আপনার সাথে শেয়ার করা হবে।");
      setTicketName("");
      setTicketContact("");
      setTicketSubject("");
      setTicketDetails("");
      setRefreshCounter(prev => prev + 1); // reload admin side tickets
      
      setTimeout(() => {
        setTicketSuccessMsg(null);
        setShowTicketModal(false);
      }, 4000);
    } catch (err: any) {
      alert(err.message || "ত্রুটি ঘটেছে।");
    } finally {
      setTicketSubmitLoading(false);
    }
  };

  // Handle FAQ Save/Update (Admin side)
  const handleFAQSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!faqQuestion || !faqAnswer) {
      alert("প্রশ্ন এবং উত্তর দুটিই প্রয়োজন।");
      return;
    }

    const url = editingFAQ ? `/api/faqs/${editingFAQ.id}` : "/api/faqs";
    const method = editingFAQ ? "PUT" : "POST";

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: faqQuestion,
          answer: faqAnswer,
          category: faqCategory
        })
      });

      if (!res.ok) {
        throw new Error("FAQ সংরক্ষণ করতে ব্যর্থ হয়েছে।");
      }

      setFaqQuestion("");
      setFaqAnswer("");
      setFaqCategory("সাধারণ");
      setEditingFAQ(null);
      setShowFAQForm(false);
      setRefreshCounter(prev => prev + 1); // trigger state refresh
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle FAQ Delete (Admin side)
  const handleFAQDelete = async (id: string) => {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই FAQ টি মুছে ফেলতে চান?")) return;
    try {
      const res = await fetch(`/api/faqs/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("FAQ মুছতে ব্যর্থ হয়েছে।");
      setRefreshCounter(prev => prev + 1);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle Ticket Status Update (Admin side)
  const handleTicketStatusChange = async (id: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });
      if (!res.ok) throw new Error("টিকিট স্ট্যাটাস পরিবর্তন করা যায়নি।");
      
      const updatedTicket = await res.json();
      setSelectedTicket(updatedTicket);
      setRefreshCounter(prev => prev + 1);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Handle Ticket Delete (Admin side)
  const handleTicketDelete = async (id: string) => {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই টিকিটটি মুছে ফেলতে চান?")) return;
    try {
      const res = await fetch(`/api/tickets/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("টিকিট মুছতে ব্যর্থ হয়েছে।");
      setSelectedTicket(null);
      setRefreshCounter(prev => prev + 1);
    } catch (err: any) {
      alert(err.message);
    }
  };

  // Pre-fill fields for editing FAQ
  const startFAQEdit = (faq: FAQ) => {
    setEditingFAQ(faq);
    setFaqQuestion(faq.question);
    setFaqAnswer(faq.answer);
    setFaqCategory(faq.category);
    setShowFAQForm(true);
  };

  // Filtered Tickets (Admin Side)
  const filteredTickets = tickets.filter(ticket => {
    const matchesSearch = 
      ticket.customerName.toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
      ticket.subject.toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
      ticket.customerContact.toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
      ticket.details.toLowerCase().includes(ticketSearchQuery.toLowerCase());
    
    const matchesStatus = ticketStatusFilter === "all" || ticket.status === ticketStatusFilter;
    const matchesCategory = ticketCategoryFilter === "all" || ticket.category === ticketCategoryFilter;

    return matchesSearch && matchesStatus && matchesCategory;
  });

  // Filtered FAQs (Customer search)
  const filteredFAQs = faqs.filter(faq => {
    return faq.question.toLowerCase().includes(faqSearchQuery.toLowerCase()) ||
           faq.answer.toLowerCase().includes(faqSearchQuery.toLowerCase()) ||
           faq.category.toLowerCase().includes(faqSearchQuery.toLowerCase());
  });

  // Suggestions for Quick Chats
  const quickSuggestions = [
    { label: "ডেলিভারি চার্জ কত?", text: "আপনাদের ডেলিভারি চার্জ কত?" },
    { label: "ডেলিভারি সময়?", text: "অর্ডার ডেলিভারি হতে কত দিন সময় লাগে?" },
    { label: "রিটার্ন পলিসি কি?", text: "প্রোডাক্ট পছন্দ না হলে কি রিটার্ন বা রিফান্ড করা যাবে?" },
    { label: "পেমেন্ট মাধ্যম কি কি?", text: "পেমেন্ট কিভাবে করব? ক্যাশ অন ডেলিভারি কি আছে?" }
  ];

  return (
    <div className="min-h-screen bg-[#f0f2f5] text-slate-800 flex flex-col font-sans" id="app_root">
      {/* Dynamic Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-40 shadow-xs" id="app_header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          
          {/* Logo Brand */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-teal-600 rounded-lg flex items-center justify-center text-white font-bold text-xl transition-all duration-200">
              স
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xl font-semibold tracking-tight text-slate-900">सहज AI</span>
                <span className="bg-teal-50 text-teal-700 text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1 border border-teal-100">
                  <Sparkles className="w-3.5 h-3.5 text-teal-600 animate-pulse" /> এআই অ্যাসিস্ট্যান্ট
                </span>
              </div>
              <p className="text-xs text-slate-500">অনলাইন গ্রাহক সেবার বিশ্বস্ত মাধ্যম</p>
            </div>
          </div>

          {/* Tab Switcher */}
          <div className="bg-slate-100 p-1 rounded-xl flex items-center gap-1 w-full sm:w-auto" id="nav_tab_group">
            <button
              onClick={() => setActiveTab("customer")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === "customer"
                  ? "bg-white text-teal-600 shadow-xs border border-slate-200/50"
                  : "text-slate-600 hover:text-slate-950 hover:bg-slate-50"
              }`}
              id="btn_customer_view"
            >
              <MessageSquare className="w-4 h-4 text-teal-600" />
              গ্রাহক পোর্টাল
            </button>
            <button
              onClick={() => setActiveTab("admin")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg transition-all ${
                activeTab === "admin"
                  ? "bg-white text-teal-600 shadow-xs border border-slate-200/50"
                  : "text-slate-600 hover:text-slate-950 hover:bg-slate-50"
              }`}
              id="btn_admin_view"
            >
              <LayoutDashboard className="w-4 h-4 text-teal-600" />
              মার্চেন্ট প্যানেল
            </button>
          </div>

        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8" id="app_main">
        
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-3" id="loading_state">
            <RefreshCw className="w-8 h-8 text-teal-600 animate-spin" />
            <p className="text-sm text-slate-500">সহজ সেবা লোড হচ্ছে...</p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-xl max-w-2xl mx-auto my-10 flex gap-3 items-start" id="error_state">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
            <div>
              <h4 className="font-semibold text-red-900">ত্রুটি দেখা দিয়েছে</h4>
              <p className="text-sm text-red-700 mt-1">{error}</p>
              <button 
                onClick={() => setRefreshCounter(prev => prev + 1)}
                className="mt-3 flex items-center gap-1.5 text-xs font-semibold text-red-900 bg-red-100 hover:bg-red-200 px-3 py-1.5 rounded-lg transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5" /> পুনরায় চেষ্টা করুন
              </button>
            </div>
          </div>
        )}

        {/* --- CUSTOMER PORTAL VIEW --- */}
        {!loading && !error && activeTab === "customer" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="customer_portal">
            
            {/* Left Side: Knowledge base / FAQs list */}
            <div className="lg:col-span-5 flex flex-col gap-6" id="customer_faq_section">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs">
                <div className="flex items-center gap-2 mb-4">
                  <BookOpen className="w-5 h-5 text-teal-600" />
                  <h3 className="text-lg font-bold text-slate-900">সহজ সাহায্য কেন্দ্র (FAQ)</h3>
                </div>

                {/* FAQ Search */}
                <div className="relative mb-4">
                  <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="প্রশ্ন বা উত্তর খুঁজুন..."
                    value={faqSearchQuery}
                    onChange={(e) => setFaqSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 text-sm border border-slate-200 rounded-xl focus:outline-hidden focus:border-teal-500 focus:ring-1 focus:ring-teal-500 transition-colors bg-slate-50"
                  />
                  {faqSearchQuery && (
                    <button 
                      onClick={() => setFaqSearchQuery("")}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Accordions */}
                <div className="space-y-2 max-h-[450px] overflow-y-auto pr-1" id="faq_accordion_list">
                  {filteredFAQs.length === 0 ? (
                    <p className="text-sm text-slate-500 text-center py-6">কোনো সাধারণ প্রশ্ন পাওয়া যায়নি।</p>
                  ) : (
                    filteredFAQs.map((faq) => {
                      const isOpen = openFAQIndex === faq.id;
                      return (
                        <div key={faq.id} className="border border-slate-100 rounded-xl bg-slate-50 overflow-hidden">
                          <button
                            onClick={() => setOpenFAQIndex(isOpen ? null : faq.id)}
                            className="w-full text-left p-3.5 flex justify-between items-start gap-2 hover:bg-slate-100/70 transition-all"
                          >
                            <div className="flex items-start gap-2">
                              <HelpCircle className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                              <span className="text-sm font-semibold text-slate-800 leading-snug">{faq.question}</span>
                            </div>
                            <span className="text-slate-400 mt-1 shrink-0">
                              {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                          </button>
                          
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden bg-white border-t border-slate-100"
                              >
                                <div className="p-4 text-sm text-slate-600 leading-relaxed">
                                  <p>{faq.answer}</p>
                                  <div className="mt-3 pt-3 border-t border-slate-100 flex justify-between items-center">
                                    <span className="bg-slate-100 text-slate-600 text-xs px-2.5 py-0.5 rounded-full font-medium">
                                      {faq.category}
                                    </span>
                                    <button
                                      onClick={() => handleSendChat(faq.question)}
                                      className="text-xs font-semibold text-teal-600 hover:text-teal-800 flex items-center gap-1 hover:underline cursor-pointer"
                                    >
                                      চ্যাটবটে জিজ্ঞেস করুন <Send className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Support Ticket Promo Card */}
              <div className="bg-gradient-to-br from-[#1a202c] to-[#111827] p-6 rounded-2xl text-white shadow-md relative overflow-hidden border border-gray-700/50">
                <div className="absolute right-0 bottom-0 opacity-10 pointer-events-none">
                  <FileText className="w-44 h-44 -mr-10 -mb-10" />
                </div>
                <h4 className="text-lg font-bold tracking-tight mb-2 flex items-center gap-2 text-teal-450">
                  <Sparkles className="w-5 h-5 text-teal-400" />
                  এআই সমাধান করতে পারছে না?
                </h4>
                <p className="text-sm text-gray-300 leading-relaxed mb-4">
                  আপনার জটিল কোয়েরি বা অর্ডারের সরাসরি সমাধান পেতে একটি গ্রাহক সেবা টিকিট তৈরি করুন। আমাদের দক্ষ এজেন্ট আপনার সমস্যার সমাধান দ্রুত নিশ্চিত করবেন।
                </p>
                <button
                  onClick={() => setShowTicketModal(true)}
                  className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-500 text-white rounded-md flex items-center justify-center font-medium transition-colors"
                  id="btn_open_ticket_modal"
                >
                  <Plus className="w-4 h-4" /> সাপোর্ট টিকিট তৈরি করুন
                </button>
              </div>
            </div>

            {/* Right Side: Chat Bot portal */}
            <div className="lg:col-span-7" id="customer_chatbot_section">
              <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden flex flex-col h-[600px]">
                
                {/* Chat Header */}
                <div className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between shadow-xs">
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <div className="w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center text-teal-700">
                        <Bot className="w-6 h-6" />
                      </div>
                      <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-slate-900 flex items-center gap-1.5">
                        গ্রাহক সেবা সহায়ক <span className="text-[10px] bg-green-105 text-green-700 font-medium px-2 py-0.5 rounded-full">অনলাইন | দ্রুত উত্তর দেয়</span>
                      </h4>
                      <p className="text-xs text-slate-500">বাংলা ভাষা ও গ্রাহক সেবা বিশেষজ্ঞ</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setChatMessages([
                        {
                          sender: "bot",
                          text: "আসসালামু আলাইকুম! আমি 'সহজ সেবা'-র এআই কাস্টমার অ্যাসিস্ট্যান্ট। ডেলিভারি, চার্জ, রিফান্ড বা যেকোনো সমস্যা সম্পর্কে আমাকে বাংলায় জিজ্ঞেস করতে পারেন।",
                          timestamp: new Date().toISOString()
                        }
                      ]);
                      setChatError(null);
                    }}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer flex items-center gap-1 text-xs font-semibold"
                    title="চ্যাট রিসেট করুন"
                  >
                    <Trash2 className="w-4 h-4" /> রিসেট
                  </button>
                </div>

                {/* Chat Messages Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6" id="chat_messages_container">
                  <AnimatePresence initial={false}>
                    {chatMessages.map((msg, index) => {
                      const isBot = msg.sender === "bot";
                      return (
                        <motion.div
                          key={index}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.2 }}
                          className={`flex gap-3 max-w-[75%] ${isBot ? "mr-auto" : "ml-auto flex-row-reverse"}`}
                        >
                          {/* Avatar */}
                          <div className={`w-8 h-8 rounded-md shrink-0 flex items-center justify-center text-xs font-bold ${
                            isBot ? "bg-teal-600 text-white" : "bg-indigo-600 text-white"
                          }`}>
                            {isBot ? "AI" : "Me"}
                          </div>

                          {/* Message Bubble */}
                          <div className={`p-4 rounded-2xl leading-relaxed text-sm ${
                            isBot 
                              ? "bg-white text-slate-800 rounded-tl-none border border-slate-200 shadow-sm" 
                              : "bg-teal-600 text-white rounded-tr-none shadow-md"
                          }`}>
                            <p className="whitespace-pre-line">{msg.text}</p>
                            <span className={`block text-[10px] mt-1 text-right ${isBot ? "text-slate-400" : "text-teal-100"}`}>
                              {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>

                  {/* Typing / Bot loading indicator */}
                  {chatLoading && (
                    <div className="flex gap-3 max-w-[75%] mr-auto" id="chat_typing_indicator">
                      <div className="w-8 h-8 rounded-md bg-teal-600 text-white shrink-0 flex items-center justify-center text-xs font-bold">
                        AI
                      </div>
                      <div className="bg-white border border-slate-200 p-4 rounded-2xl rounded-tl-none shadow-sm flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-teal-600 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></span>
                        <span className="w-2 h-2 bg-teal-600 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></span>
                        <span className="w-2 h-2 bg-teal-600 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></span>
                      </div>
                    </div>
                  )}

                  {/* Chat error notice */}
                  {chatError && (
                    <div className="bg-amber-50 border border-amber-200 p-3.5 rounded-xl text-amber-800 text-xs flex gap-2 items-start max-w-md mx-auto my-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <div>
                        <p>{chatError}</p>
                        <button 
                          onClick={() => handleSendChat()}
                          className="mt-1.5 font-bold text-teal-700 hover:underline flex items-center gap-1"
                        >
                          আবার চেষ্টা করুন <RefreshCw className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Suggestions bar */}
                <div className="px-4 py-3 bg-slate-50 border-t border-slate-100 flex gap-2 overflow-x-auto whitespace-nowrap scrollbar-none" id="suggestions_bar">
                  {quickSuggestions.map((suggestion, index) => (
                    <button
                      key={index}
                      onClick={() => handleSendChat(suggestion.text)}
                      className="px-4 py-2 bg-white border border-teal-500 text-teal-600 rounded-full text-xs font-medium hover:bg-teal-50 transition-colors shrink-0 cursor-pointer"
                    >
                      {suggestion.label}
                    </button>
                  ))}
                </div>

                {/* Chat Input form */}
                <div className="p-6 bg-white border-t border-gray-200">
                  <div className="relative">
                    <input
                      type="text"
                      placeholder="আপনার প্রশ্ন এখানে বাংলায় লিখুন..."
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSendChat();
                      }}
                      className="w-full py-4 pl-6 pr-24 bg-slate-100 border-none rounded-xl focus:ring-2 focus:ring-teal-500 text-gray-750 text-sm focus:outline-hidden"
                      disabled={chatLoading}
                      id="input_chat_box"
                    />
                    <div className="absolute right-2 top-2 bottom-2 flex space-x-1">
                      <button
                        onClick={() => handleSendChat()}
                        disabled={chatLoading || !inputMessage.trim()}
                        className="px-6 bg-teal-600 text-white rounded-lg font-bold hover:bg-teal-700 transition-colors disabled:opacity-50 cursor-pointer text-xs"
                        id="btn_send_message"
                      >
                        পাঠান
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex justify-between items-center">
                    <span className="text-[10px] text-gray-400">सहায়ক AI ভুল তথ্য দিতে পারে। গুরুত্বপূর্ণ তথ্য যাচাই করে নিন।</span>
                    <button 
                      onClick={() => setShowTicketModal(true)}
                      className="text-xs font-bold text-teal-600 hover:text-teal-800 flex items-center gap-1 hover:underline cursor-pointer"
                    >
                      সাপোর্ট টিকিট তৈরি করুন <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            </div>

          </div>
        )}

        {/* --- CUSTOMER SUPPORT TICKET SUBMISSION MODAL --- */}
        <AnimatePresence>
          {showTicketModal && (
            <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-50 flex items-center justify-center p-4" id="ticket_modal_backdrop">
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl border border-slate-200 flex flex-col max-h-[90vh]"
                id="ticket_modal"
              >
                {/* Modal Header */}
                <div className="bg-slate-50 border-b border-slate-200 px-6 py-4 flex justify-between items-center">
                  <div className="flex items-center gap-2">
                    <FileText className="w-5 h-5 text-teal-600" />
                    <h3 className="text-lg font-bold text-slate-900">কাস্টমার সাপোর্ট টিকিট তৈরি করুন</h3>
                  </div>
                  <button 
                    onClick={() => setShowTicketModal(false)}
                    className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Modal Form Body */}
                <form onSubmit={handleTicketSubmit} className="p-6 overflow-y-auto space-y-4">
                  {ticketSuccessMsg ? (
                    <motion.div 
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-5 rounded-xl flex items-start gap-3"
                    >
                      <CheckCircle className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-emerald-900 text-sm">সফল হয়েছে!</h4>
                        <p className="text-sm mt-1 leading-relaxed">{ticketSuccessMsg}</p>
                      </div>
                    </motion.div>
                  ) : (
                    <>
                      <div className="bg-teal-50/50 border border-teal-100 p-3.5 rounded-xl text-xs text-teal-800 leading-relaxed">
                        <strong>বিঃদ্রঃ:</strong> বর্তমান চ্যাট উইন্ডোর কথোপকথনটি (যদি থাকে) স্বয়ংক্রিয়ভাবে টিকিটের সাথে সংযুক্ত হয়ে যাবে যাতে আমাদের সাপোর্ট এজেন্ট খুব সহজে আপনার প্রবলেম বুঝতে পারেন।
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">আপনার নাম *</label>
                          <input
                            type="text"
                            required
                            placeholder="যেমন: আবরার আহমেদ"
                            value={ticketName}
                            onChange={(e) => setTicketName(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 bg-slate-50"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">যোগাযোগের নম্বর / ইমেইল *</label>
                          <input
                            type="text"
                            required
                            placeholder="যেমন: 017xxxxxxxx বা name@mail.com"
                            value={ticketContact}
                            onChange={(e) => setTicketContact(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 bg-slate-50"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">সমস্যার ধরণ (ক্যাটাগরি) *</label>
                          <select
                            value={ticketCategory}
                            onChange={(e) => setTicketCategory(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 bg-slate-50 cursor-pointer"
                          >
                            <option value="অর্ডার সমস্যা">অর্ডার সমস্যা</option>
                            <option value="রিটার্ন ও রিফান্ড">রিটার্ন ও রিফান্ড</option>
                            <option value="পেমেন্ট ও রিফান্ড">পেমেন্ট ও রিফান্ড</option>
                            <option value="প্রযুক্তিগত সমস্যা">প্রযুক্তিগত সমস্যা</option>
                            <option value="অন্যান্য জিজ্ঞাসা">অন্যান্য জিজ্ঞাসা</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-xs font-semibold text-slate-600 mb-1.5">টিকিটের বিষয় (Subject) *</label>
                          <input
                            type="text"
                            required
                            placeholder="যেমন: পণ্য ডেলিভারি বিলম্ব"
                            value={ticketSubject}
                            onChange={(e) => setTicketSubject(e.target.value)}
                            className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 bg-slate-50"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">সমস্যার বিস্তারিত বিবরণ *</label>
                        <textarea
                          required
                          rows={4}
                          placeholder="আপনার প্রবলেম বা অভিযোগটি এখানে বিস্তারিতভাবে লিখুন..."
                          value={ticketDetails}
                          onChange={(e) => setTicketDetails(e.target.value)}
                          className="w-full px-3.5 py-2 text-sm border border-slate-200 rounded-lg focus:outline-hidden focus:border-teal-500 bg-slate-50"
                        />
                      </div>

                      <div className="flex justify-end gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => setShowTicketModal(false)}
                          className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                        >
                          বাতিল
                        </button>
                        <button
                          type="submit"
                          disabled={ticketSubmitLoading}
                          className="px-5 py-2 text-sm font-semibold bg-teal-600 hover:bg-teal-700 text-white rounded-lg flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                        >
                          {ticketSubmitLoading ? (
                            <>
                              <RefreshCw className="w-4 h-4 animate-spin" /> সাবমিট হচ্ছে...
                            </>
                          ) : "টিকিট সাবমিট করুন"}
                        </button>
                      </div>
                    </>
                  )}
                </form>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {!loading && !error && activeTab === "admin" && (
          <div className="space-y-6" id="merchant_portal">
            
            {/* KPI Stats Bento Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4" id="admin_kpi_cards">
              
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold text-slate-500 block">মোট সাপোর্ট টিকিট</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-slate-950">{tickets.length}</span>
                  <span className="text-xs text-teal-600">টি টিকিট</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold text-orange-600 block">নতুন টিকিট</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-orange-650">{tickets.filter(t => t.status === "new").length}</span>
                  <span className="bg-orange-50 text-orange-700 text-[10px] px-1.5 py-0.2 rounded-full font-bold">নতুন</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold text-teal-600 block">চলমান (Pending)</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-teal-700">{tickets.filter(t => t.status === "pending").length}</span>
                  <span className="text-[10px] text-slate-500">প্রগতিশীল</span>
                </div>
              </div>

              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-xs font-semibold text-emerald-600 block">সমাধানকৃত (Resolved)</span>
                <div className="flex items-baseline gap-2 mt-1">
                  <span className="text-2xl font-bold text-emerald-700">{tickets.filter(t => t.status === "resolved").length}</span>
                  <span className="bg-emerald-50 text-emerald-700 text-[10px] px-1.5 py-0.2 rounded-full font-bold">সমাধানকৃত</span>
                </div>
              </div>

            </div>

            {/* Admin subnavigation bar */}
            <div className="border-b border-slate-200 flex justify-between items-center pb-2">
              <div className="flex gap-4">
                <button
                  onClick={() => setAdminSubTab("tickets")}
                  className={`pb-2.5 text-sm font-bold border-b-2 transition-all ${
                    adminSubTab === "tickets"
                      ? "border-blue-600 text-blue-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                  id="tab_view_tickets"
                >
                  গ্রাহক টিকিটসমূহ ({tickets.length})
                </button>
                <button
                  onClick={() => setAdminSubTab("faqs")}
                  className={`pb-2.5 text-sm font-bold border-b-2 transition-all ${
                    adminSubTab === "faqs"
                      ? "border-blue-600 text-blue-700"
                      : "border-transparent text-slate-500 hover:text-slate-800"
                  }`}
                  id="tab_manage_faqs"
                >
                  জ্ঞানকোষ ও এআই এফএকিউ ম্যানেজার ({faqs.length})
                </button>
              </div>

              <button
                onClick={() => setRefreshCounter(prev => prev + 1)}
                className="p-2 text-slate-500 hover:text-slate-700 bg-white rounded-lg border border-slate-200 flex items-center justify-center cursor-pointer shadow-2xs"
                title="রিফ্রেশ করুন"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            {/* SUB-TAB 1: CUSTOMER TICKETS VIEW */}
            {adminSubTab === "tickets" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="tickets_module">
                
                {/* Tickets list filters & items */}
                <div className="lg:col-span-5 flex flex-col gap-4">
                  
                  {/* Filters block */}
                  <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input
                        type="text"
                        placeholder="কাস্টমার নাম, বিষয়, বিবরণ খুঁজুন..."
                        value={ticketSearchQuery}
                        onChange={(e) => setTicketSearchQuery(e.target.value)}
                        className="w-full pl-9 pr-4 py-1.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">স্ট্যাটাস ফিল্টার</label>
                        <select
                          value={ticketStatusFilter}
                          onChange={(e) => setTicketStatusFilter(e.target.value)}
                          className="w-full p-1.5 text-xs border border-slate-200 rounded-md bg-slate-50 cursor-pointer"
                        >
                          <option value="all">সবগুলো</option>
                          <option value="new">নতুন</option>
                          <option value="pending">চলমান</option>
                          <option value="resolved">সমাধানকৃত</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-500 mb-1">ক্যাটাগরি ফিল্টার</label>
                        <select
                          value={ticketCategoryFilter}
                          onChange={(e) => setTicketCategoryFilter(e.target.value)}
                          className="w-full p-1.5 text-xs border border-slate-200 rounded-md bg-slate-50 cursor-pointer"
                        >
                          <option value="all">সবগুলো</option>
                          <option value="অর্ডার সমস্যা">অর্ডার সমস্যা</option>
                          <option value="রিটার্ন ও রিফান্ড">রিটার্ন ও রিফান্ড</option>
                          <option value="পেমেন্ট ও রিফান্ড">পেমেন্ট ও রিফান্ড</option>
                          <option value="প্রযুক্তিগত সমস্যা">প্রযুক্তিগত সমস্যা</option>
                          <option value="অন্যান্য জিজ্ঞাসা">অন্যান্য জিজ্ঞাসা</option>
                        </select>
                      </div>
                    </div>
                  </div>

                  {/* Ticket List */}
                  <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs max-h-[500px] overflow-y-auto">
                    <div className="bg-slate-50 border-b border-slate-100 px-4 py-3">
                      <h4 className="text-xs font-bold text-slate-600">টিকিট তালিকা ({filteredTickets.length})</h4>
                    </div>

                    <div className="divide-y divide-slate-100" id="admin_ticket_list">
                      {filteredTickets.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-500">কোনো সাপোর্ট টিকিট পাওয়া যায়নি।</div>
                      ) : (
                        filteredTickets.map((ticket) => {
                          const isSelected = selectedTicket?.id === ticket.id;
                          return (
                            <button
                              key={ticket.id}
                              onClick={() => setSelectedTicket(ticket)}
                              className={`w-full text-left p-4 hover:bg-slate-50 transition-all flex flex-col gap-2 relative ${
                                isSelected ? "bg-blue-50/50 border-l-4 border-blue-600" : ""
                              }`}
                            >
                              <div className="flex justify-between items-start gap-2">
                                <span className="text-xs font-bold text-slate-900 leading-snug">{ticket.subject}</span>
                                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                  ticket.status === "new" 
                                    ? "bg-orange-50 text-orange-700" 
                                    : ticket.status === "pending"
                                      ? "bg-blue-50 text-blue-700"
                                      : "bg-emerald-50 text-emerald-700"
                                }`}>
                                  {ticket.status === "new" ? "নতুন" : ticket.status === "pending" ? "চলমান" : "সমাধানকৃত"}
                                </span>
                              </div>

                              <p className="text-[11px] text-slate-500 line-clamp-1">{ticket.details}</p>

                              <div className="flex justify-between items-center mt-1 text-[10px] text-slate-400">
                                <span className="font-semibold text-slate-600">{ticket.customerName}</span>
                                <span>{new Date(ticket.createdAt).toLocaleDateString("bn-BD")}</span>
                              </div>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>

                </div>

                {/* Right Side: Ticket Details and Associated Chat Log */}
                <div className="lg:col-span-7">
                  {selectedTicket ? (
                    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs space-y-6 p-6" id="ticket_inspector">
                      
                      {/* Ticket Header Actions */}
                      <div className="border-b border-slate-100 pb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs text-slate-400 font-mono font-bold">আইডি: #{selectedTicket.id}</span>
                            <span className="bg-slate-100 text-slate-600 text-[10px] px-2 py-0.5 rounded-full font-medium">
                              {selectedTicket.category}
                            </span>
                          </div>
                          <h3 className="text-base font-bold text-slate-900 mt-1">{selectedTicket.subject}</h3>
                        </div>

                        {/* Dropdown status actions */}
                        <div className="flex items-center gap-2">
                          <select
                            value={selectedTicket.status}
                            onChange={(e) => handleTicketStatusChange(selectedTicket.id, e.target.value)}
                            className="p-1.5 text-xs border border-slate-200 rounded-md bg-slate-50 cursor-pointer font-semibold"
                          >
                            <option value="new">নতুন চিহ্নিত করুন</option>
                            <option value="pending">চলমান চিহ্নিত করুন</option>
                            <option value="resolved">সমাধানকৃত চিহ্নিত করুন</option>
                          </select>
                          <button
                            onClick={() => handleTicketDelete(selectedTicket.id)}
                            className="p-1.5 text-red-600 hover:text-red-800 hover:bg-red-50 rounded-lg border border-red-200 cursor-pointer"
                            title="টিকিটটি মুছে ফেলুন"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Customer Details info */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-lg text-xs border border-slate-100">
                        <div>
                          <span className="text-slate-400 block font-semibold mb-0.5">গ্রাহকের নাম:</span>
                          <span className="text-slate-800 font-bold text-sm">{selectedTicket.customerName}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold mb-0.5">মোবাইল / ইমেইল:</span>
                          <span className="text-slate-800 font-mono font-bold">{selectedTicket.customerContact}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold mb-0.5">তৈরির সময়:</span>
                          <span className="text-slate-800 font-bold">
                            {new Date(selectedTicket.createdAt).toLocaleString("bn-BD")}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block font-semibold mb-0.5">স্ট্যাটাস:</span>
                          <span className={`inline-block font-bold text-xs px-2 py-0.5 rounded-full mt-0.5 ${
                            selectedTicket.status === "new" 
                              ? "bg-orange-50 text-orange-700" 
                              : selectedTicket.status === "pending"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-emerald-50 text-emerald-700"
                          }`}>
                            {selectedTicket.status === "new" ? "নতুন টিকিট" : selectedTicket.status === "pending" ? "চলমান" : "সমাধান সম্পন্ন"}
                          </span>
                        </div>
                      </div>

                      {/* Ticket detailed description */}
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">গ্রাহকের অভিযোগ / বিবরণ</h4>
                        <div className="p-4 bg-slate-100/50 border border-slate-200/50 rounded-lg text-sm text-slate-800 leading-relaxed font-medium">
                          {selectedTicket.details}
                        </div>
                      </div>

                      {/* Associated Chat transcript logs */}
                      <div>
                        <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                          <MessageSquare className="w-4 h-4 text-slate-500" />
                          এআই চ্যাটবটের সাথে কথোপকথন হিস্ট্রি
                        </h4>
                        
                        {selectedTicket.chatHistory && selectedTicket.chatHistory.length > 0 ? (
                          <div className="border border-slate-200 rounded-lg overflow-hidden max-h-[300px] overflow-y-auto divide-y divide-slate-100" id="ticket_chat_history">
                            {selectedTicket.chatHistory.map((chat, chatIdx) => {
                              const isUser = chat.sender === "user";
                              return (
                                <div key={chatIdx} className={`p-3 text-xs leading-relaxed flex gap-2 ${
                                  isUser ? "bg-slate-50/50" : "bg-blue-50/10"
                                }`}>
                                  <span className={`font-bold shrink-0 ${isUser ? "text-blue-700" : "text-slate-600"}`}>
                                    {isUser ? "গ্রাহক:" : "এআই বট:"}
                                  </span>
                                  <p className="text-slate-800 flex-1 whitespace-pre-line">{chat.text}</p>
                                  <span className="text-[9px] text-slate-400 self-end">
                                    {new Date(chat.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <p className="text-xs text-slate-400 italic bg-slate-50 p-4 rounded-lg text-center">
                            গ্রাহক সরাসরি টিকিট তৈরি করেছেন, চ্যাটবটে কোনো কথোপকথন রেকর্ড করা হয়নি।
                          </p>
                        )}
                      </div>

                    </div>
                  ) : (
                    <div className="bg-slate-100/40 border border-slate-200/50 rounded-xl p-16 text-center text-slate-500" id="ticket_empty_inspector">
                      <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                      <p className="text-sm font-semibold">বাম পাশের তালিকা থেকে একটি সাপোর্ট টিকিট সিলেক্ট করুন।</p>
                      <p className="text-xs text-slate-400 mt-1">টিকিটের বিবরণ ও গ্রাহক চ্যাট হিস্ট্রি দেখার জন্য সিলেক্ট করা আবশ্যক।</p>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* SUB-TAB 2: KNOWLEDGE BASE / FAQ CRUD MANAGER */}
            {adminSubTab === "faqs" && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start" id="faq_crud_module">
                
                {/* FAQ Add/Edit Form */}
                <div className="lg:col-span-4 bg-white p-5 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="flex items-center gap-2 mb-4">
                    <HelpCircle className="w-5 h-5 text-blue-600" />
                    <h3 className="text-sm font-bold text-slate-900">
                      {editingFAQ ? "FAQ সংশোধন বা এডিট করুন" : "নতুন সাধারণ জিজ্ঞাসা (FAQ) যোগ করুন"}
                    </h3>
                  </div>

                  <form onSubmit={handleFAQSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">ক্যাটাগরি</label>
                      <select
                        value={faqCategory}
                        onChange={(e) => setFaqCategory(e.target.value)}
                        className="w-full p-2 text-xs border border-slate-200 rounded-lg bg-slate-50 cursor-pointer"
                      >
                        <option value="সাধারণ">সাধারণ</option>
                        <option value="ডেলিভারি">ডেলিভারি</option>
                        <option value="রিটার্ন ও রিফান্ড">রিটার্ন ও রিফান্ড</option>
                        <option value="পেমেন্ট">পেমেন্ট</option>
                        <option value="গ্রাহক সেবা">গ্রাহক সেবা</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">গ্রাহকের সম্ভাব্য প্রশ্ন *</label>
                      <input
                        type="text"
                        required
                        placeholder="যেমন: আপনাদের ডেলিভারি চার্জ কত?"
                        value={faqQuestion}
                        onChange={(e) => setFaqQuestion(e.target.value)}
                        className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-slate-50"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1">এআই এর স্ট্যান্ডার্ড উত্তর *</label>
                      <textarea
                        required
                        rows={5}
                        placeholder="আপনার ব্র্যান্ড অনুযায়ী সঠিক এবং তথ্যসমৃদ্ধ উত্তর বাংলায় লিখুন..."
                        value={faqAnswer}
                        onChange={(e) => setFaqAnswer(e.target.value)}
                        className="w-full p-2.5 text-xs border border-slate-200 rounded-lg bg-slate-50 resize-none"
                      />
                    </div>

                    <div className="flex gap-2 pt-2">
                      {editingFAQ && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingFAQ(null);
                            setFaqQuestion("");
                            setFaqAnswer("");
                            setFaqCategory("সাধারণ");
                          }}
                          className="flex-1 bg-slate-100 hover:bg-slate-250 text-slate-700 text-xs py-2 rounded-lg font-bold transition-all cursor-pointer"
                        >
                          বাতিল
                        </button>
                      )}
                      <button
                        type="submit"
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-xs py-2 rounded-lg font-bold transition-all shadow-md shadow-blue-100 cursor-pointer"
                      >
                        {editingFAQ ? "হালনাগাদ (Update) করুন" : "FAQ যোগ করুন"}
                      </button>
                    </div>
                  </form>
                </div>

                {/* FAQ List manager */}
                <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl overflow-hidden shadow-2xs">
                  <div className="bg-slate-50 border-b border-slate-100 px-5 py-4 flex justify-between items-center">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">বর্তমান জ্ঞানকোষ (FAQs)</h3>
                      <p className="text-[10px] text-slate-500 mt-0.5">এখানে করা যেকোনো পরিবর্তন এআই চ্যাটবট তাৎক্ষণিকভাবে রপ্ত করে নেবে!</p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100" id="admin_faq_manager_list">
                    {faqs.length === 0 ? (
                      <p className="text-sm text-slate-500 text-center py-10">কোনো FAQ পাওয়া যায়নি। অনুগ্রহ করে যোগ করুন।</p>
                    ) : (
                      faqs.map((faq) => (
                        <div key={faq.id} className="p-5 hover:bg-slate-50/50 transition-colors flex justify-between items-start gap-4">
                          <div className="space-y-1.5 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="bg-blue-50 text-blue-700 text-[10px] px-2.5 py-0.5 rounded-full font-bold">
                                {faq.category}
                              </span>
                              <span className="text-[10px] text-slate-400 font-mono">আইডি: {faq.id}</span>
                            </div>
                            <h4 className="text-sm font-bold text-slate-900 leading-snug">{faq.question}</h4>
                            <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{faq.answer}</p>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => startFAQEdit(faq)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                              title="সম্পাদনা করুন"
                            >
                              <Edit className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleFAQDelete(faq.id)}
                              className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
                              title="মুছে ফেলুন"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

              </div>
            )}

          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 mt-12 py-6 text-slate-500 text-xs text-center" id="app_footer_nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-2">
          <p className="font-medium text-slate-700">সহজ সেবা © ২০২৬ - এআই এবং বাংলা কাস্টমার রিলেশনশিপ পোর্টাল</p>
          <p className="text-slate-400">Gemini 3.5-Flash দ্বারা চালিত স্বয়ংক্রিয় ন্যাচারাল ল্যাঙ্গুয়েজ প্রসেসিং কাস্টমার চ্যাটবট</p>
        </div>
      </footer>
    </div>
  );
}
