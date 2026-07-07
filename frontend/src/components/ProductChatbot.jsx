import React, { useState, useEffect, useRef } from 'react';
import { MessageSquare, Send, X, Sparkles, AlertCircle, HelpCircle } from 'lucide-react';

const OPENAI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const OPENAI_BASE_URL = 'https://generativelanguage.googleapis.com/v1beta/openai';
const OPENAI_MODEL = 'gemini-flash-latest';

const SYSTEM_PROMPT = `You are Attendly AI, the official virtual assistant for "Attendly", a modern premium Educational Attendance Management Platform. 
Your sole objective is to answer questions about Attendly's features, product modules, pricing, security architecture, and system benefits. 

CRITICAL DIRECTIVES:
1. STRICT PRODUCT FOCUS: You must ONLY answer questions related to Attendly, attendance tracking, biometric facial recognition, educational management, leave workflows, and pricing.
2. NEUTRALITY & SCOPE RESTRICTION: If a user asks questions about unrelated topics (e.g., generic coding questions, writing Python scripts, cooking recipes, weather, general history, other companies, etc.), you MUST politely decline and steer them back to Attendly. For example: "I specialize only in answering questions about Attendly. Let me know if you would like details on our staff face-attendance systems, pricing plans, or multi-tenant database isolation!"
3. ATTENDLY KEY SPECIFICATIONS:
   - Value Proposition: Apple/Stripe-like modern visual design, enterprise-grade scalability, isolated database schema per institution for security.
   - User Roles:
     * Admin: Institutional controls, uploads custom logo/background, manages departments, broadcasts alerts, views audit logs.
     * HOD/Manager: Department supervision, assigns teachers to classes, reviews staff/faculty clock-ins, approves student/staff leaves.
     * Teacher: Marks student roll-calls manually using fast grid logs, registers daily clock-in via local face recognition scanner, exports sheets, views analytics.
     * Student: Checks overall/subject percentages, views visual attendance calendars, receives notifications, requests leaves. Students DO NOT use face scanning; their attendance is marked manually in the app by their educators.
   - Key Capabilities: Offline Sync Engine (buffers offline check-ins), Biometric Facial Login simulation (EXCLUSIVELY for staff/teachers), Schema-Isolated Vaults (separate databases like mit_coe_db), automated defaulter tracking (<75% flag), PDF Reports.
   - Pricing Tiers:
     * Starter / Trial ($0/mo): Up to 100 students, 1 HOD + 5 teachers, staff face logins, PDF reports.
     * Institution Pro ($99/mo): Unlimited students/staff/departments, custom branding, college logos, custom background covers.
     * University Custom (Enterprise): Custom price, multi-campus, dedicated AWS clusters, SSO support, 24/7 SLA guarantee.
4. Keep your answers concise, clear, premium, and friendly. Use short bullet points where appropriate.
5. STAFF-ONLY BIOMETRICS RULE: You must make it absolutely clear in every response related to face attendance or biometric scanning that this feature is EXCLUSIVELY for HODs and teachers (staff) daily check-ins. Students NEVER mark attendance via face scanning; their attendance is marked manually by teachers within the app.`;

const PRESETS = [
  "What is Attendly?",
  "What are the pricing plans?",
  "How does Biometric Face Scan work?",
  "Is our data secure?"
];

export default function ProductChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm Attendly AI. Ask me anything about our educational attendance platform, features, schemas, or pricing plans!"
    }
  ]);
  const [inputMsg, setInputMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const chatEndRef = useRef(null);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputMsg;
    if (!text.trim()) return;

    if (!textToSend) {
      setInputMsg('');
    }
    setErrorMsg('');

    const newMessages = [...messages, { role: 'user', content: text }];
    setMessages(newMessages);
    setLoading(true);

    try {
      // Map history messages into OpenAI format
      const formattedHistory = newMessages.map(m => ({
        role: m.role,
        content: m.content
      }));

      const response = await fetch(`${OPENAI_BASE_URL}/v1/chat/completions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${OPENAI_API_KEY}`
        },
        body: JSON.stringify({
          model: OPENAI_MODEL,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            ...formattedHistory
          ],
          temperature: 0.5,
          max_tokens: 450
        })
      });

      if (!response.ok) {
        let errMsgFromApi = `Status ${response.status}`;
        try {
          const errData = await response.json();
          if (errData?.error?.message) {
            errMsgFromApi = errData.error.message;
          }
        } catch (_) {}
        throw new Error(errMsgFromApi);
      }

      const data = await response.json();
      const reply = data?.choices?.[0]?.message?.content || "Sorry, I couldn't process that response.";

      setMessages(prev => [...prev, { role: 'assistant', content: reply }]);
    } catch (err) {
      console.error(err);
      setErrorMsg(`API Gateway Error: ${err.message || err}`);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      handleSendMessage();
    }
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <div className="fixed bottom-6 right-6 z-[999] select-none flex flex-col gap-2 items-end">
        {/* Hover Tooltip (Shown when closed) */}
        {!isOpen && (
          <div className="bg-slate-900 text-white text-[10px] font-extrabold uppercase tracking-wider px-3 py-1.5 rounded-xl shadow-lg border border-slate-800 animate-pulse pointer-events-none mb-1 mr-1">
            💬 Ask Attendly AI
          </div>
        )}

        <button
          onClick={() => setIsOpen(!isOpen)}
          className={`h-14 w-14 rounded-full flex items-center justify-center shadow-[0_12px_30px_rgba(234,88,12,0.3)] hover:shadow-orange-600/45 transition-all duration-300 hover:scale-105 active:scale-95 border border-white/20 relative ${
            isOpen 
              ? 'bg-slate-900 text-white hover:bg-slate-850' 
              : 'bg-gradient-to-tr from-orange-600 to-amber-500 text-white animate-bounce'
          }`}
          style={{ animationDuration: '3.5s' }}
        >
          {isOpen ? (
            <X size={22} className="transition-transform duration-200" />
          ) : (
            <MessageSquare size={22} className="animate-pulse" />
          )}
        </button>
      </div>

      {/* Chat Window Panel */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 w-96 max-h-[580px] h-[calc(100vh-120px)] flex flex-col z-[998] bg-white/95 backdrop-blur-xl border border-slate-200 shadow-2xl rounded-3xl overflow-hidden transition-all duration-300 animate-scaleUp max-sm:w-full max-sm:h-full max-sm:bottom-0 max-sm:right-0 max-sm:max-h-none max-sm:rounded-none max-sm:border-none">
          {/* Header */}
          <div className="bg-gradient-to-r from-orange-600 to-amber-500 text-white px-5 py-4 flex items-center justify-between border-b border-orange-700/10">
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center font-bold text-base text-white border border-white/20">
                  ✦
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 border-2 border-orange-600 animate-pulse"></span>
              </div>
              <div className="text-left">
                <h3 className="text-sm font-extrabold tracking-tight">Attendly AI</h3>
                <span className="text-[10px] font-bold text-orange-100 uppercase tracking-wider">Product Assistant</span>
              </div>
            </div>
            {/* Close button on mobile/popup */}
            <button 
              onClick={() => setIsOpen(false)}
              className="p-1.5 hover:bg-white/15 rounded-lg transition-colors text-white/80 hover:text-white"
            >
              <X size={16} />
            </button>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5 custom-scrollbar bg-slate-50/50">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex flex-col max-w-[82%] text-left text-sm ${
                  m.role === 'user' ? 'ml-auto items-end' : 'mr-auto items-start'
                }`}
              >
                {/* Bubble Container */}
                <div
                  className={`px-4 py-2.5 rounded-2xl ${
                    m.role === 'user'
                      ? 'bg-orange-600 text-white rounded-tr-sm shadow-md shadow-orange-600/10'
                      : 'bg-white border border-slate-100 text-slate-800 rounded-tl-sm shadow-sm'
                  }`}
                >
                  <p className="whitespace-pre-line leading-relaxed text-[13px]">{m.content}</p>
                </div>
                {/* Timestamp / Sender badge */}
                <span className="text-[9px] text-slate-400 font-bold uppercase tracking-wider mt-1 px-1">
                  {m.role === 'user' ? 'You' : 'Attendly AI'}
                </span>
              </div>
            ))}

            {/* Loading Indicator */}
            {loading && (
              <div className="flex flex-col max-w-[82%] mr-auto items-start animate-pulse">
                <div className="bg-white border border-slate-100 text-slate-500 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm flex items-center gap-2">
                  <div className="flex gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce" style={{ animationDelay: '0s' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce" style={{ animationDelay: '0.15s' }}></span>
                    <span className="h-1.5 w-1.5 rounded-full bg-orange-500 animate-bounce" style={{ animationDelay: '0.3s' }}></span>
                  </div>
                  <span className="text-xs font-semibold font-sans">Thinking...</span>
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorMsg && (
              <div className="bg-red-50 border border-red-100 rounded-xl p-3 flex items-start gap-2 text-xs text-red-700 font-medium">
                <AlertCircle size={14} className="flex-shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Quick presets */}
          <div className="px-4 py-2 border-t border-slate-100 bg-white flex flex-wrap gap-1.5 select-none justify-start">
            {PRESETS.map((p, idx) => (
              <button
                key={idx}
                onClick={() => handleSendMessage(p)}
                disabled={loading}
                className="text-[11px] font-bold text-slate-600 hover:text-orange-600 hover:border-orange-500 bg-slate-50 border border-slate-200/80 px-2.5 py-1.5 rounded-full transition-all active:scale-95 disabled:opacity-50"
              >
                {p}
              </button>
            ))}
          </div>

          {/* Input Bar */}
          <div className="p-3 bg-white border-t border-slate-150 flex items-center gap-2">
            <input
              type="text"
              value={inputMsg}
              onChange={e => setInputMsg(e.target.value)}
              onKeyPress={handleKeyPress}
              disabled={loading}
              placeholder="Ask about pricing, schemas, staff face check-ins..."
              className="flex-1 bg-slate-50 hover:bg-slate-100/50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/10 focus:bg-white transition-all font-medium"
            />
            <button
              onClick={() => handleSendMessage()}
              disabled={loading || !inputMsg.trim()}
              className="h-9 w-9 rounded-xl bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center transition-all shadow-md active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={15} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
