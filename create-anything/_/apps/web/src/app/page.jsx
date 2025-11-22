"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import {
  Send,
  MessageCircle,
  Target,
  TrendingUp,
  AlertTriangle,
  CheckCircle,
  X,
  BarChart3,
} from "lucide-react";

export default function MeetingModerator() {
  const [meetingTopic, setMeetingTopic] = useState("");
  const [isTopicSet, setIsTopicSet] = useState(false);
  const [messages, setMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showOffTopicModal, setShowOffTopicModal] = useState(false);
  const [offTopicFeedback, setOffTopicFeedback] = useState(null);
  const [stats, setStats] = useState({ total: 0, onTopic: 0, offTopic: 0 });
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const localAnalyze = (message, topic) => {
    const toWords = (s) => s.toLowerCase().match(/[a-z0-9]+/g) || [];
    const msgWords = new Set(toWords(message));
    const topicWords = toWords(topic);
    const overlap = topicWords.filter((w) => msgWords.has(w)).length;
    const relevanceScore = Math.min(
      100,
      Math.round((overlap / Math.max(1, topicWords.length)) * 100)
    );
    const isRelevant = relevanceScore >= 50;
    return {
      isRelevant,
      relevanceScore,
      feedback: isRelevant
        ? "Message appears related to the topic"
        : `Irrelevant — off-topic for "${topic}"`,
      suggestion: isRelevant ? "Proceed" : `Redirect to topic: "${topic}"`,
    };
  };

  const analyzeMessage = async (message, topic) => {
    try {
      const response = await fetch("/integrations/anthropic-claude-sonnet-4/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            {
              role: "system",
              content:
                "You are an AI meeting moderator. Analyze if the following message is relevant to the meeting topic. Respond with JSON containing isRelevant, relevanceScore, feedback, suggestion.",
            },
            {
              role: "user",
              content: `Meeting Topic: "${topic}"\nMessage to analyze: "${message}"`,
            },
          ],
          json_schema: {
            name: "message_analysis",
            schema: {
              type: "object",
              properties: {
                isRelevant: { type: "boolean" },
                relevanceScore: { type: "number" },
                feedback: { type: "string" },
                suggestion: { type: "string" },
              },
              required: ["isRelevant", "relevanceScore", "feedback", "suggestion"],
              additionalProperties: false,
            },
          },
        }),
      });
      if (response.ok) {
        const data = await response.json();
        return JSON.parse(data.choices[0].message.content);
      }
    } catch (_) {}
    return localAnalyze(message, topic);
  };

  const handleSendMessage = async () => {
    if (!currentMessage.trim() || isAnalyzing) return;

    setIsAnalyzing(true);
    const messageText = currentMessage.trim();
    setCurrentMessage("");

    // Analyze message with AI
    const analysis = await analyzeMessage(messageText, meetingTopic);

    // Create message object
    const newMessage = {
      id: Date.now(),
      text: messageText,
      timestamp: new Date(),
      isRelevant: analysis.isRelevant,
      relevanceScore: analysis.relevanceScore,
      feedback: analysis.feedback,
      author: "You",
    };

    // Add message to chat
    setMessages((prev) => [...prev, newMessage]);

    // Update statistics
    setStats((prev) => ({
      total: prev.total + 1,
      onTopic: analysis.isRelevant ? prev.onTopic + 1 : prev.onTopic,
      offTopic: !analysis.isRelevant ? prev.offTopic + 1 : prev.offTopic,
    }));

    // Show off-topic modal if needed
    if (!analysis.isRelevant) {
      setOffTopicFeedback({
        feedback: analysis.feedback,
        suggestion: analysis.suggestion,
      });
      setShowOffTopicModal(true);
    }

    setIsAnalyzing(false);
    inputRef.current?.focus();
  };

  const handleSetTopic = () => {
    if (meetingTopic.trim()) {
      setIsTopicSet(true);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isTopicSet) {
        handleSendMessage();
      } else {
        handleSetTopic();
      }
    }
  };

  const formatTime = (timestamp) => {
    return new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(timestamp);
  };

  if (!isTopicSet) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-indigo-900/20 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/30 rounded-3xl p-8 shadow-2xl">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-gradient-to-r from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <Target className="w-10 h-10 text-white" />
              </div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-4">
                Meeting Moderator
              </h1>
              <p className="text-gray-600 dark:text-gray-300">
                Set your meeting topic to get started with AI-powered moderation
              </p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Meeting Topic
                </label>
                <input
                  type="text"
                  value={meetingTopic}
                  onChange={(e) => setMeetingTopic(e.target.value)}
                  onKeyPress={handleKeyPress}
                  placeholder="e.g., Q4 Marketing Strategy Discussion"
                  className="w-full px-4 py-4 bg-white/50 dark:bg-gray-700/50 border border-gray-200/50 dark:border-gray-600/50 rounded-2xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-transparent transition-all duration-300 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400"
                />
              </div>
              <button
                onClick={handleSetTopic}
                disabled={!meetingTopic.trim()}
                className="w-full py-4 px-6 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] disabled:hover:scale-100 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
              >
                Start Meeting
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-violet-50 via-purple-50 to-indigo-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-indigo-900/20">
      {/* Header with Stats */}
      <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border-b border-white/20 dark:border-gray-700/30">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h1 className="text-2xl lg:text-3xl font-bold bg-gradient-to-r from-violet-600 to-purple-600 bg-clip-text text-transparent mb-2">
                AI Meeting Moderator
              </h1>
              <div className="flex items-center gap-3">
                <Target className="w-5 h-5 text-violet-600" />
                <span className="text-gray-700 dark:text-gray-300 font-medium">
                  Topic: {meetingTopic}
                </span>
              </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-gradient-to-r from-blue-500/10 to-indigo-500/10 dark:from-blue-400/20 dark:to-indigo-400/20 backdrop-blur-sm border border-blue-200/30 dark:border-blue-400/30 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <BarChart3 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  <span className="text-sm font-semibold text-blue-700 dark:text-blue-300">
                    Total
                  </span>
                </div>
                <div className="text-2xl font-bold text-blue-800 dark:text-blue-200">
                  {stats.total}
                </div>
              </div>

              <div className="bg-gradient-to-r from-green-500/10 to-emerald-500/10 dark:from-green-400/20 dark:to-emerald-400/20 backdrop-blur-sm border border-green-200/30 dark:border-green-400/30 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                  <span className="text-sm font-semibold text-green-700 dark:text-green-300">
                    On Topic
                  </span>
                </div>
                <div className="text-2xl font-bold text-green-800 dark:text-green-200">
                  {stats.onTopic}
                </div>
              </div>

              <div className="bg-gradient-to-r from-red-500/10 to-pink-500/10 dark:from-red-400/20 dark:to-pink-400/20 backdrop-blur-sm border border-red-200/30 dark:border-red-400/30 rounded-2xl p-4 text-center">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
                  <span className="text-sm font-semibold text-red-700 dark:text-red-300">
                    Off Topic
                  </span>
                </div>
                <div className="text-2xl font-bold text-red-800 dark:text-red-200">
                  {stats.offTopic}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Chat Area */}
      <div className="max-w-4xl mx-auto p-4 h-[calc(100vh-200px)] flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto mb-4 space-y-4">
          {messages.length === 0 ? (
            <div className="text-center py-12">
              <MessageCircle className="w-16 h-16 text-gray-400 dark:text-gray-600 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 text-lg">
                Start chatting! Messages will be analyzed for relevance.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div key={message.id} className="flex justify-end">
                <div
                  className={`max-w-sm lg:max-w-md px-6 py-4 rounded-3xl shadow-lg ${
                    message.isRelevant
                      ? "bg-gradient-to-r from-green-500 to-emerald-600 text-white"
                      : "bg-gradient-to-r from-red-500 to-pink-600 text-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-2">
                    <span className="font-semibold text-sm opacity-90">
                      {message.author}
                    </span>
                    <div className="flex items-center gap-2">
                      {message.isRelevant ? (
                        <CheckCircle className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                      <span className="text-xs opacity-75">
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm leading-relaxed">{message.text}</p>
                  <div className="mt-3 pt-3 border-t border-white/20">
                    <div className="flex items-center gap-2 mb-1">
                      {message.isRelevant ? (
                        <TrendingUp className="w-3 h-3" />
                      ) : (
                        <AlertTriangle className="w-3 h-3" />
                      )}
                      <span className="text-xs font-medium">
                        {message.isRelevant
                          ? `Relevance: ${message.relevanceScore}%`
                          : `Irrelevant — Warning: Off-topic for "${meetingTopic}"`}
                      </span>
                    </div>
                    <p className="text-xs opacity-90">{message.feedback}</p>
                  </div>
                </div>
              </div>
            ))
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="bg-white/70 dark:bg-gray-800/70 backdrop-blur-xl border border-white/20 dark:border-gray-700/30 rounded-3xl p-4 shadow-xl">
          <div className="flex gap-4">
            <input
              ref={inputRef}
              type="text"
              value={currentMessage}
              onChange={(e) => setCurrentMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message..."
              disabled={isAnalyzing}
              className="flex-1 px-4 py-3 bg-transparent border-none focus:outline-none text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 text-lg"
            />
            <button
              onClick={handleSendMessage}
              disabled={!currentMessage.trim() || isAnalyzing}
              className="px-6 py-3 bg-gradient-to-r from-violet-500 to-purple-600 hover:from-violet-600 hover:to-purple-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold rounded-2xl transition-all duration-300 transform hover:scale-105 disabled:hover:scale-100 disabled:cursor-not-allowed flex items-center gap-2 shadow-lg"
            >
              {isAnalyzing ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Send className="w-5 h-5" />
              )}
              {isAnalyzing ? "Analyzing..." : "Send"}
            </button>
          </div>
        </div>
      </div>

      {/* Off-Topic Modal */}
      {showOffTopicModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="max-w-md w-full bg-gradient-to-br from-white to-red-50 dark:from-gray-800 dark:to-red-900/20 rounded-3xl p-8 shadow-2xl border border-red-200/50 dark:border-red-500/30 transform animate-in zoom-in-95 duration-300">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-r from-red-500 to-pink-600 rounded-2xl flex items-center justify-center mx-auto mb-6">
                <AlertTriangle className="w-8 h-8 text-white" />
              </div>

              <h3 className="text-2xl font-bold text-red-800 dark:text-red-200 mb-4">
                Off-Topic Alert!
              </h3>

              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-500/30 rounded-2xl p-4 mb-6">
                <p className="text-sm text-red-700 dark:text-red-300 mb-3">
                  <strong>Why it's off-topic:</strong>{" "}
                  {offTopicFeedback?.feedback}
                </p>
                <p className="text-sm text-red-600 dark:text-red-400">
                  <strong>💡 Suggestion:</strong> {offTopicFeedback?.suggestion}
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowOffTopicModal(false)}
                  className="flex-1 px-4 py-3 bg-gradient-to-r from-gray-500 to-gray-600 hover:from-gray-600 hover:to-gray-700 text-white font-semibold rounded-2xl transition-all duration-300 transform hover:scale-105"
                >
                  Got it!
                </button>
                <button
                  onClick={() => {
                    setMeetingTopic("");
                    setIsTopicSet(false);
                    setMessages([]);
                    setStats({ total: 0, onTopic: 0, offTopic: 0 });
                    setShowOffTopicModal(false);
                  }}
                  className="px-4 py-3 bg-red-100 dark:bg-red-900/30 hover:bg-red-200 dark:hover:bg-red-900/50 text-red-700 dark:text-red-300 font-semibold rounded-2xl transition-all duration-300 transform hover:scale-105 border border-red-300 dark:border-red-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
