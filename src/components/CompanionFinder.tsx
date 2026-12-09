import React, { useState } from "react";
import {
  Users,
  ShieldCheck,
  Star,
  MessageSquare,
  Send,
  UserCheck,
  Languages,
  Sparkles,
  Award,
  ChevronLeft,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { CompanionProfile, CompanionMatch, CompanionMessage } from "../types";

interface CompanionFinderProps {
  companions: CompanionProfile[];
  matches: CompanionMatch[];
  messages: CompanionMessage[];
  onMatchAction: (companionId: string, action: "request" | "accept" | "reject") => void;
  onSendMessage: (companionId: string, text: string) => void;
}

function ChatView({
  activeCompanion,
  filteredMessages,
  chatInput,
  setChatInput,
  onSendMessage,
  onClose,
}: {
  activeCompanion: CompanionProfile;
  filteredMessages: CompanionMessage[];
  chatInput: string;
  setChatInput: (v: string) => void;
  onSendMessage: (id: string, text: string) => void;
  onClose: () => void;
}) {
  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    onSendMessage(activeCompanion.id, chatInput.trim());
    setChatInput("");
  };

  return (
    <div className="flex flex-col h-full bg-neutral-50">
      <div className="flex items-center justify-between p-4 border-b border-neutral-200 bg-white shrink-0">
        <button onClick={onClose} className="btn btn-ghost btn-sm p-2 rounded-xl" aria-label="Back to companion list">
          <ChevronLeft className="w-5 h-5" />
        </button>

        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="relative">
            <img src={activeCompanion.avatar} alt={activeCompanion.name} className="w-10 h-10 rounded-full border-2 border-neutral-200 object-cover" />
            <span className="absolute bottom-0 right-0 w-3 h-3 bg-success-500 border-2 border-white rounded-full" />
          </div>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h4 className="font-semibold text-neutral-900 truncate">{activeCompanion.name}</h4>
              <span className="badge badge-success gap-1 text-xs">
                <ShieldCheck className="w-3 h-3" />
                Verified
              </span>
            </div>
            <p className="text-xs text-neutral-500 font-mono truncate">Route Match · Trust Score: {activeCompanion.trustScore}%</p>
          </div>
        </div>
      </div>

      <div className="flex-1 p-4 overflow-y-auto flex flex-col gap-3">
        {filteredMessages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center">
            <Users className="w-10 h-10 text-neutral-300 mb-3 animate-bounce" />
            <p className="font-medium text-neutral-900">Say Hello to {activeCompanion.name}!</p>
            <p className="text-sm text-neutral-500 mt-1 max-w-xs">Coordinate departure times, hotel check-ins, or transport reservations.</p>
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const isUser = msg.senderId === "user";
            return (
              <div key={msg.id} className={`flex flex-col max-w-[80%] ${isUser ? "self-end items-end" : "self-start items-start"}`}>
                <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${isUser ? "bg-primary-600 text-white rounded-tr-md" : "bg-white border border-neutral-200 text-neutral-800 rounded-tl-md"}`}>
                  {msg.text}
                </div>
                <span className="text-[10px] text-neutral-400 mt-1 px-1">{new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSend} className="p-4 border-t border-neutral-200 bg-white shrink-0">
        <div className="flex gap-2">
          <input type="text" placeholder={`Message ${activeCompanion.name.split(" ")[0]}...`} value={chatInput} onChange={(e) => setChatInput(e.target.value)} className="flex-1 input" />
          <button type="submit" className="btn btn-primary p-2 rounded-xl"><Send className="w-5 h-5" /></button>
        </div>
      </form>
    </div>
  );
}

function CompanionList({
  companions,
  matches,
  onMatchAction,
  onOpenChat,
}: {
  companions: CompanionProfile[];
  matches: CompanionMatch[];
  onMatchAction: (companionId: string, action: "request" | "accept" | "reject") => void;
  onOpenChat: (id: string) => void;
}) {
  const getMatchStatus = (companionId: string) => {
    const match = matches.find((m) => m.companionId === companionId);
    return match ? match.status : "none";
  };

  const getMatchPercentage = (companionId: string) => {
    const match = matches.find((m) => m.companionId === companionId);
    return match ? match.matchPercentage : 50;
  };

  const getSharedInterests = (companionId: string) => {
    const match = matches.find((m) => m.companionId === companionId);
    return match ? match.sharedInterests : [];
  };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-neutral-200 bg-neutral-50/50 shrink-0">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="font-semibold text-neutral-900 flex items-center gap-2">
              <Users className="w-5 h-5 text-primary-600" />
              Saathi Matchmaker
            </h4>
            <p className="text-sm text-neutral-500 mt-1">Find verified companions on your route &amp; schedule</p>
          </div>
          <div className="badge badge-primary flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" />
            {companions.length} co-travelers online
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {companions.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center text-center text-neutral-500">
            <Users className="w-12 h-12 mb-3" />
            <p className="font-medium text-neutral-900">No companions available</p>
            <p className="text-sm mt-1">Check back later for travelers on your route</p>
          </div>
        ) : (
          companions.map((comp) => {
            const status = getMatchStatus(comp.id);
            const pct = getMatchPercentage(comp.id);
            const interests = getSharedInterests(comp.id);

            return (
              <div key={comp.id} className="card card-interactive p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-start gap-4 flex-1 min-w-0">
                  <div className="relative shrink-0">
                    <img src={comp.avatar} alt={comp.name} className="w-12 h-12 rounded-full border-2 border-white shadow-md object-cover" />
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-success-500 border-2 border-white rounded-full" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h5 className="font-semibold text-neutral-900 truncate">{comp.name}</h5>
                      <span className="badge bg-secondary-900 border-secondary-700 text-white text-[10px]">{comp.verificationStatus}</span>
                    </div>

                    <p className="text-xs text-neutral-500 mt-1 flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      {comp.rating} Rating · Age {comp.age} · {comp.travelStyle} Style
                    </p>

                    <div className="flex items-center gap-1.5 mt-2 text-xs text-neutral-500">
                      <Languages className="w-3.5 h-3.5 text-neutral-400" />
                      <span className="truncate">{comp.languages.join(", ")}</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {interests.map((interest, idx) => (
                        <span key={idx} className="badge badge-primary text-[10px]">{interest}</span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex sm:flex-col items-end gap-2.5 w-full sm:w-auto sm:border-l sm:border-neutral-200 sm:pl-4">
                  <div className="text-right">
                    <span className="text-[10px] text-neutral-400 font-mono block mb-1">Match Factor</span>
                    <span className="badge badge-primary">{pct}% Compatible</span>
                  </div>

                  {status === "none" && (
                    <button onClick={() => onMatchAction(comp.id, "request")} className="btn btn-primary btn-sm w-full sm:w-auto">Request Match</button>
                  )}

                  {status === "sent" && (
                    <span className="badge bg-neutral-100 border-neutral-200 text-neutral-600">Pending Match</span>
                  )}

                  {status === "received" && (
                    <div className="flex gap-2 w-full sm:w-auto">
                      <button onClick={() => onMatchAction(comp.id, "reject")} className="btn btn-secondary btn-sm flex-1"><XCircle className="w-3.5 h-3.5" /> Decline</button>
                      <button onClick={() => onMatchAction(comp.id, "accept")} className="btn btn-primary btn-sm flex-1"><CheckCircle2 className="w-3.5 h-3.5" /> Accept</button>
                    </div>
                  )}

                  {status === "accepted" && (
                    <button onClick={() => onOpenChat(comp.id)} className="btn btn-primary btn-sm w-full sm:w-auto gap-2"><MessageSquare className="w-4 h-4" /> Chat Now</button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export default function CompanionFinder({
  companions = [],
  matches = [],
  messages = [],
  onMatchAction,
  onSendMessage,
}: CompanionFinderProps) {
  const [activeCompanionId, setActiveCompanionId] = useState<string | null>(null);
  const [chatInput, setChatInput] = useState("");

  const activeCompanion = companions.find((c) => c.id === activeCompanionId);
  const filteredMessages = messages.filter(
    (m) =>
      (m.senderId === "user" && m.recipientId === activeCompanionId) ||
      (m.senderId === activeCompanionId && m.recipientId === "user")
  );

  if (activeCompanionId && activeCompanion) {
    return (
      <div className="card card-elevated flex flex-col h-[500px] overflow-hidden">
        <ChatView
          activeCompanion={activeCompanion}
          filteredMessages={filteredMessages}
          chatInput={chatInput}
          setChatInput={setChatInput}
          onSendMessage={onSendMessage}
          onClose={() => setActiveCompanionId(null)}
        />
      </div>
    );
  }

  return (
    <div className="card card-elevated flex flex-col h-[500px] overflow-hidden">
      <CompanionList
        companions={companions}
        matches={matches}
        onMatchAction={onMatchAction}
        onOpenChat={setActiveCompanionId}
      />
    </div>
  );
}