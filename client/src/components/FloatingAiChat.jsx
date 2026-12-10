import React, { useState, useEffect, useRef } from 'react';
import { Send, X, Bot, Sparkles, MessageSquare, Headphones, ChevronDown } from 'lucide-react';
import { sound } from '../utils/sound';

export default function FloatingAiChat({ currentUser, onOpenAuth }) {
  const [isOpen, setIsOpen] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'ai',
      text: 'Hello! I am the LuduStar Pro AI Support Assistant. How can I help you today?',
      time: 'Now'
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const chatBottomRef = useRef(null);

  useEffect(() => {
    if (chatBottomRef.current) {
      chatBottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTyping, isOpen]);

  // Intelligent English AI Knowledge Base
  const generateAiReply = (userQuery) => {
    const q = userQuery.toLowerCase();

    if (q.includes('deposit') || q.includes('recharge') || q.includes('balance') || q.includes('add money')) {
      return 'To deposit, open the Wallet and click "Deposit". Send money to the listed bKash, Nagad, or Rocket number and submit your Transaction ID (TrxID). Admin will verify and credit your balance promptly.';
    }
    if (q.includes('withdraw') || q.includes('cashout') || q.includes('payout')) {
      return 'To withdraw, set your default withdrawal number in your Profile, then go to Wallet > Withdraw. Withdrawals are processed within 15–45 minutes after Admin approval.';
    }
    if (q.includes('bonus') || q.includes('50') || q.includes('free')) {
      return 'New accounts receive a 50 BDT Welcome Bonus! You can use it immediately to play Ludo, Chess, or Carrom matches.';
    }
    if (q.includes('ludo') || q.includes('play') || q.includes('match') || q.includes('carrom') || q.includes('chess')) {
      return 'Select Ludo, Chess, or Carrom from the Home screen, choose your entry stake, and tap "Play Quick Match" to start!';
    }
    if (q.includes('friend') || q.includes('room') || q.includes('code')) {
      return 'To play with friends, tap "Create Private Room for Friends" in the Game Lobby and share the 6-character room code.';
    }
    if (q.includes('support') || q.includes('help') || q.includes('dispute') || q.includes('issue')) {
      return 'For any account issue or match dispute, open your Profile tab and tap "24/7 Customer Support & Help" to submit a ticket.';
    }
    if (q.includes('hello') || q.includes('hi') || q.includes('hey')) {
      return 'Hello! How can I assist you today? Feel free to ask about deposits, withdrawals, bonuses, or game rules.';
    }

    return 'Thank you for reaching out! Our 24/7 support team is here to help. You can ask about deposits, withdrawals, room codes, or match rules.';
  };

  const handleSendMessage = (e) => {
    e?.preventDefault();
    if (!inputText.trim()) return;

    sound.playClick();
    const userMsg = {
      id: 'user_' + Date.now(),
      sender: 'user',
      text: inputText.trim(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };

    setMessages(prev => [...prev, userMsg]);
    const query = inputText.trim();
    setInputText('');
    setIsTyping(true);

    // AI thinking delay
    setTimeout(() => {
      const replyText = generateAiReply(query);
      const aiMsg = {
        id: 'ai_' + Date.now(),
        sender: 'ai',
        text: replyText,
        time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      setMessages(prev => [...prev, aiMsg]);
      setIsTyping(false);
      sound.playTick();
    }, 900);
  };

  const quickQuestions = [
    'How do I deposit money?',
    'How does the 50 BDT bonus work?',
    'How long do withdrawals take?',
    'How to play with friends?'
  ];

  if (isDismissed) return null;

  return (
    <>
      {/* 🎧 Floating Support Agent Avatar Button (Matching 3rd Image) */}
      {!isOpen && (
        <div className="fixed bottom-20 right-3.5 sm:bottom-6 sm:right-6 z-40 flex items-center justify-center">
          {/* Close/Hide Button (X) to dismiss live chat until refresh */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              sound.playClick();
              setIsDismissed(true);
            }}
            title="Close live chat"
            className="absolute -top-2 -left-2 w-5 h-5 rounded-full bg-slate-900 hover:bg-rose-600 border border-slate-700 hover:border-rose-500 text-slate-300 hover:text-white flex items-center justify-center shadow-md transition z-50 cursor-pointer"
          >
            <X className="w-3 h-3 stroke-[2.5]" />
          </button>

          <button
            onClick={() => {
              sound.playClick();
              setIsOpen(true);
            }}
            title="24/7 Live Support & Help"
            className="group cursor-pointer transition-transform transform hover:scale-110 active:scale-95"
          >
            <div className="relative w-14 h-14 rounded-full bg-[#0b1c3d] p-1 border-2 border-cyan-400 shadow-[0_8px_20px_rgba(6,182,212,0.5)] flex items-center justify-center overflow-visible">
              {/* Customer Support Avatar Character with Headset */}
              <svg viewBox="0 0 100 100" className="w-full h-full rounded-full">
                {/* Headset arc */}
                <path d="M 24 50 A 26 26 0 0 1 76 50" fill="none" stroke="#06b6d4" strokeWidth="6" strokeLinecap="round" />
                {/* Headset earpieces */}
                <rect x="18" y="42" width="8" height="18" rx="4" fill="#0284c7" />
                <rect x="74" y="42" width="8" height="18" rx="4" fill="#0284c7" />
                {/* Face */}
                <circle cx="50" cy="50" r="23" fill="#ffedd5" />
                {/* Hair */}
                <path d="M 27 50 C 27 34, 73 34, 73 50 Z" fill="#b45309" />
                {/* Eyes */}
                <circle cx="43" cy="48" r="3.2" fill="#0f172a" />
                <circle cx="57" cy="48" r="3.2" fill="#0f172a" />
                {/* Smile */}
                <path d="M 43 57 Q 50 63, 57 57" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" />
                {/* Shirt Collar */}
                <path d="M 33 72 L 50 66 L 67 72 L 67 90 L 33 90 Z" fill="#2563eb" />
                <polygon points="50,68 45,80 55,80" fill="#f59e0b" />
                {/* Microphone boom */}
                <path d="M 22 55 Q 35 70, 42 66" fill="none" stroke="#0284c7" strokeWidth="3" strokeLinecap="round" />
                <circle cx="43" cy="65" r="3.5" fill="#ef4444" />
              </svg>

              {/* Pulsating Green Online Indicator (Bottom-Right) */}
              <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-[#070b14]" />
              </span>
            </div>
          </button>
        </div>
      )}

      {/* 💬 Slide-in AI Support Chat Window */}
      {isOpen && (
        <div className="fixed bottom-0 right-0 sm:bottom-6 sm:right-6 z-50 w-full sm:w-88 sm:max-w-sm h-[520px] max-h-[90vh] bg-slate-950 border border-slate-800 rounded-t-3xl sm:rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.9)] flex flex-col overflow-hidden animate-in slide-in-from-bottom-5">
          {/* Header */}
          <div className="p-3.5 bg-gradient-to-r from-slate-900 to-slate-950 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="relative w-9 h-9 rounded-full bg-[#0b1c3d] border border-cyan-400 flex items-center justify-center shadow-md">
                <Headphones className="w-5 h-5 text-cyan-400" />
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-900" />
              </div>
              <div>
                <span className="text-xs font-black text-white flex items-center gap-1.5">
                  24/7 Live AI Support
                  <span className="text-[9px] bg-cyan-500/20 text-cyan-300 px-1.5 py-0.2 rounded font-bold">
                    ONLINE
                  </span>
                </span>
                <span className="text-[10px] text-slate-400 block">Instant Answers &amp; Assistance</span>
              </div>
            </div>

            <button
              onClick={() => setIsOpen(false)}
              className="p-1.5 rounded-xl hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 p-3 overflow-y-auto space-y-3 text-xs bg-slate-950/90">
            {messages.map((m) => {
              const isAi = m.sender === 'ai';
              return (
                <div key={m.id} className={`flex items-start gap-2 ${isAi ? '' : 'flex-row-reverse'}`}>
                  {isAi && (
                    <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
                      <Bot className="w-3.5 h-3.5" />
                    </div>
                  )}

                  <div className={`max-w-[82%] p-3 rounded-2xl ${
                    isAi
                      ? 'bg-slate-900 border border-slate-800 text-slate-200'
                      : 'bg-gradient-to-r from-amber-500 to-orange-500 text-slate-950 font-medium'
                  }`}>
                    <p className="leading-relaxed whitespace-pre-wrap">{m.text}</p>
                    <span className={`text-[9px] block text-right mt-1 font-mono ${isAi ? 'text-slate-500' : 'text-slate-900/70'}`}>
                      {m.time}
                    </span>
                  </div>
                </div>
              );
            })}

            {isTyping && (
              <div className="flex items-center gap-2 text-slate-400 text-xs">
                <div className="w-6 h-6 rounded-full bg-cyan-500/20 border border-cyan-500/40 text-cyan-400 flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5 animate-spin" />
                </div>
                <span className="text-[11px] animate-pulse">Support assistant is typing...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick FAQ Suggestion Pills */}
          <div className="px-3 py-2 bg-slate-950 border-t border-slate-850 flex gap-1.5 overflow-x-auto no-scrollbar">
            {quickQuestions.map((q, idx) => (
              <button
                key={idx}
                onClick={() => {
                  setInputText(q);
                }}
                className="whitespace-nowrap px-2.5 py-1 rounded-xl bg-slate-900 hover:bg-slate-850 border border-slate-800 text-[10px] text-slate-300 font-bold transition shrink-0 cursor-pointer"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input Form */}
          <form onSubmit={handleSendMessage} className="p-2.5 bg-slate-950 border-t border-slate-800 flex gap-1.5">
            <input
              type="text"
              placeholder="Type your question..."
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="flex-1 px-3 py-2.5 rounded-xl bg-slate-900 border border-slate-800 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
            <button
              type="submit"
              disabled={!inputText.trim()}
              className={`px-3.5 py-2.5 rounded-xl font-bold text-xs flex items-center justify-center transition ${
                inputText.trim()
                  ? 'bg-gradient-to-r from-cyan-500 to-blue-500 text-slate-950 cursor-pointer shadow-md'
                  : 'bg-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
