/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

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
} from "lucide-react";
import { CompanionProfile, CompanionMatch, CompanionMessage } from "../types";

interface CompanionFinderProps {
  companions: CompanionProfile[];
  matches: CompanionMatch[];
  messages: CompanionMessage[];
  onMatchAction: (companionId: string, action: "request" | "accept" | "reject") => void;
  onSendMessage: (companionId: string, text: string) => void;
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

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !activeCompanionId) return;
    onSendMessage(activeCompanionId, chatInput.trim());
    setChatInput("");
  };

  return (
    <div className="bg-white border border-slate-150/60 rounded-3xl overflow-hidden shadow-sm h-[500px]">
      {/* If Chat Terminal is active */}
      {activeCompanionId && activeCompanion ? (
        <div className="flex flex-col h-full bg-slate-50">
          {/* Chat Terminal Header */}
          <div className="bg-white border-b border-slate-100 p-4.5 flex justify-between items-center shrink-0 shadow-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setActiveCompanionId(null)}
                className="p-1.5 hover:bg-slate-50 rounded-xl border border-slate-100 text-slate-500 cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="relative">
                <img
                  src={activeCompanion.avatar}
                  alt={activeCompanion.name}
                  className="w-10 h-10 rounded-full border border-slate-100 object-cover"
                />
                <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-white rounded-full" />
              </div>

              <div>
                <div className="flex items-center gap-1.5">
                  <h4 className="text-sm font-bold text-secondary-800">{activeCompanion.name}</h4>
                  <span className="text-[9px] bg-sky-50 border border-sky-100 px-1.5 py-0.2 rounded-md text-sky-700 font-bold flex items-center gap-0.5">
                    <ShieldCheck className="w-3 h-3 text-sky-500" /> Verified
                  </span>
                </div>
                <p className="text-[10px] text-slate-500 font-mono">
                  Route Match • Trust Score: {activeCompanion.trustScore}%
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold bg-primary-50 text-primary-700 border border-primary-100 px-3 py-1 rounded-xl">
                {getMatchPercentage(activeCompanion.id)}% Match
              </span>
            </div>
          </div>

          {/* Messages Body */}
          <div className="flex-1 p-5 overflow-y-auto flex flex-col gap-3.5">
            {filteredMessages.length === 0 ? (
              <div className="my-auto text-center">
                <Users className="w-8 h-8 text-slate-300 mx-auto mb-2 animate-bounce" />
                <p className="text-xs text-slate-500 font-medium">Say Hello to {activeCompanion.name}!</p>
                <p className="text-[10px] text-slate-400 max-w-xs mx-auto mt-0.5">
                  Coordinate your departure times, hotel check-ins, or transport reservations.
                </p>
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const isUser = msg.senderId === "user";
                return (
                  <div key={msg.id} className={`flex flex-col max-w-[80%] ${isUser ? "self-end items-end" : "self-start items-start"}`}>
                    <div
                      className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed font-medium shadow-sm ${
                        isUser ? "bg-secondary-800 text-white rounded-tr-none" : "bg-white border border-slate-150 text-secondary-700 rounded-tl-none"
                      }`}
                    >
                      {msg.text}
                    </div>
                    <span className="text-[8px] text-slate-400 font-mono mt-1 px-1">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Messages Input Footer */}
          <form onSubmit={handleSend} className="bg-white border-t border-slate-100 p-4.5 flex gap-2 shrink-0">
            <input
              type="text"
              placeholder={`Send message to ${activeCompanion.name.split(" ")[0]}...`}
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              className="flex-1 px-4 py-2.5 bg-slate-50 border border-slate-150 rounded-2xl text-xs text-secondary-700 focus:outline-none focus:ring-1 focus:ring-secondary-900 placeholder-slate-400 font-medium"
            />
            <button
              type="submit"
              className="w-10 h-10 bg-secondary-800 hover:bg-secondary-700 text-white rounded-2xl flex items-center justify-center transition-colors cursor-pointer shadow-sm shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Companion Directory List */
        <div className="flex flex-col h-full bg-white">
          <div className="p-4.5 border-b border-slate-100 flex justify-between items-center shrink-0 bg-slate-50/50">
            <div>
              <h4 className="text-sm font-bold text-secondary-800 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-primary-500" />
                Saathi Matchmaker
              </h4>
              <p className="text-[10px] text-slate-500">Find companions traversing the same path & timing</p>
            </div>
            <div className="bg-primary-50 border border-primary-100 rounded-xl px-2.5 py-1 text-[10px] font-bold text-primary-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5" /> 3 Co-Travelers Online
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4.5 flex flex-col gap-4">
            {companions.map((comp) => {
              const status = getMatchStatus(comp.id);
              const pct = getMatchPercentage(comp.id);
              const interests = getSharedInterests(comp.id);

              return (
                <div
                  key={comp.id}
                  className="bg-white border border-slate-150 hover:border-slate-300 rounded-3xl p-4.5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 transition-all"
                >
                  {/* Left: Companion info */}
                  <div className="flex items-start gap-3">
                    <div className="relative">
                      <img
                        src={comp.avatar}
                        alt={comp.name}
                        className="w-12 h-12 rounded-full border-2 border-white shadow-md object-cover"
                      />
                      <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-white rounded-full" />
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5">
                        <h5 className="text-xs font-bold text-secondary-800">{comp.name}</h5>
                        <span className="text-[8px] bg-secondary-800 border border-secondary-700 px-1.5 py-0.2 rounded-md text-slate-200 font-bold flex items-center gap-0.5">
                          {comp.verificationStatus}
                        </span>
                      </div>

                      <p className="text-[10px] text-slate-500 mt-1 font-medium flex items-center gap-1">
                        <Star className="w-3 h-3 text-amber-500 fill-amber-500" />
                        {comp.rating} Rating • Age {comp.age} • {comp.travelStyle} Style
                      </p>

                      <div className="flex items-center gap-1.5 mt-2.5 text-[9px] text-slate-500">
                        <Languages className="w-3.5 h-3.5 text-slate-400" />
                        {comp.languages.join(", ")}
                      </div>

                      {/* Shared Interests */}
                      <div className="flex flex-wrap gap-1 mt-3">
                        {interests.map((interest, idx) => (
                          <span
                            key={idx}
                            className="text-[9px] bg-primary-50 text-primary-700 border border-primary-100 px-2 py-0.5 rounded-full font-bold"
                          >
                            {interest}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Right: Matches percentages and action triggers */}
                  <div className="flex sm:flex-col items-end gap-2.5 justify-between w-full sm:w-auto sm:border-l sm:border-slate-100 sm:pl-5">
                    <div className="text-left sm:text-right">
                      <span className="text-[9px] text-slate-400 block font-mono">Match Factor</span>
                      <span className="text-xs font-extrabold text-primary-600 bg-primary-50 px-2 py-0.5 rounded-lg border border-primary-100 inline-block mt-0.5">
                        {pct}% Compatible
                      </span>
                    </div>

                    {status === "none" && (
                      <button
                        onClick={() => onMatchAction(comp.id, "request")}
                        className="px-4 py-2 bg-secondary-900 hover:bg-secondary-700 text-white rounded-2xl text-[10px] font-bold transition-all cursor-pointer shadow-sm"
                      >
                        Request Match
                      </button>
                    )}

                    {status === "sent" && (
                      <span className="px-3.5 py-1.5 bg-slate-50 border border-slate-150 text-slate-500 rounded-2xl text-[10px] font-bold">
                        Pending Match
                      </span>
                    )}

                    {status === "received" && (
                      <div className="flex gap-1.5">
                        <button
                          onClick={() => onMatchAction(comp.id, "reject")}
                          className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-[10px] cursor-pointer"
                        >
                          Decline
                        </button>
                        <button
                          onClick={() => onMatchAction(comp.id, "accept")}
                          className="px-3.5 py-1.5 bg-primary-500 hover:bg-primary-600 text-secondary-900 font-bold rounded-xl text-[10px] cursor-pointer shadow-sm"
                        >
                          Accept
                        </button>
                      </div>
                    )}

                    {status === "accepted" && (
                      <button
                        onClick={() => setActiveCompanionId(comp.id)}
                        className="px-4 py-2 bg-secondary-900 hover:bg-secondary-700 text-white rounded-2xl text-[10px] font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
                      >
                        <MessageSquare className="w-3.5 h-3.5 text-primary-400" />
                        Chat Now
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
