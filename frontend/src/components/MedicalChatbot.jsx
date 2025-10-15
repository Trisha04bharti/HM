import React, { useState, useEffect, useRef, useContext } from "react";
import { AppContext } from "../context/AppContext";
import { assets } from "../assets/assets";
import { useNavigate } from "react-router-dom";

const MedicalChatbot = () => {
  const { backendUrl, token } = useContext(AppContext);
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  // Load chat history when component mounts
  useEffect(() => {
    if (token && isOpen) {
      fetchChatHistory();
    }
  }, [token, isOpen]);

  // Auto scroll to bottom when messages update
  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const fetchChatHistory = async () => {
    try {
      const response = await fetch(`${backendUrl}/api/chat/history`, {
        headers: {
          token: token,
        },
      });
      const data = await response.json();
      if (data.success) {
        setMessages(data.conversations);
      }
    } catch (error) {
      console.error("Error fetching chat history:", error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isLoading) return;

    const userMessage = {
      role: "user",
      message: inputMessage,
      timestamp: new Date().toISOString(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage("");
    setIsLoading(true);

    try {
      const response = await fetch(`${backendUrl}/api/chat/send`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          token: token,
        },
        body: JSON.stringify({
          message: userMessage.message,
        }),
      });

      const data = await response.json();

      if (data.success) {
        const botMessage = {
          role: "assistant",
          message: data.message,
          timestamp: new Date().toISOString(),
          suggestedDoctor: data.suggestedDoctor,
        };
        setMessages(prev => [...prev, botMessage]);
      } else {
        console.error("Failed to get response");
      }
    } catch (error) {
      console.error("Error sending message:", error);
      const errorMessage = {
        role: "assistant",
        message: "Sorry, I'm having trouble connecting. Please try again later.",
        timestamp: new Date().toISOString(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = async () => {
    if (window.confirm("Are you sure you want to clear your chat history?")) {
      try {
        const response = await fetch(`${backendUrl}/api/chat/clear`, {
          method: "POST",
          headers: {
            token: token,
          },
        });
        const data = await response.json();
        if (data.success) {
          setMessages([]);
        }
      } catch (error) {
        console.error("Error clearing chat:", error);
      }
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const bookAppointment = (docId) => {
    if (docId) {
      navigate(`/appointment/${docId}`);
    } else {
      navigate("/doctors");
    }
    setIsOpen(false);
  };

  // Don't render if user is not logged in
  if (!token) return null;

  return (
    <>
      {/* Floating Chat Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 right-6 bg-primary text-white rounded-full p-4 shadow-lg hover:scale-110 transition-all duration-300 z-50 flex items-center gap-2 pulse-animation"
        >
          <svg 
            xmlns="http://www.w3.org/2000/svg" 
            className="h-6 w-6" 
            fill="none" 
            viewBox="0 0 24 24" 
            stroke="currentColor"
          >
            <path 
              strokeLinecap="round" 
              strokeLinejoin="round" 
              strokeWidth={2} 
              d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" 
            />
          </svg>
          <span className="hidden sm:inline font-medium">Medical Assistant</span>
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          className={`fixed bottom-6 right-6 bg-white rounded-2xl shadow-2xl z-50 transition-all duration-300 ${
            isMinimized ? "h-16 w-80" : "h-[600px] w-[400px] max-w-[90vw]"
          } flex flex-col border border-gray-200`}
        >
          {/* Header */}
          <div className="bg-primary text-white p-4 rounded-t-2xl flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-lg">
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-5 w-5" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" 
                  />
                </svg>
              </div>
              <div>
                <h3 className="font-semibold">Medical Assistant</h3>
                {isLoading && (
                  <span className="text-xs opacity-80">Typing...</span>
                )}
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                title={isMinimized ? "Maximize" : "Minimize"}
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-4 w-4" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d={isMinimized ? "M5 15l7-7 7 7" : "M19 9l-7 7-7-7"} 
                  />
                </svg>
              </button>
              <button
                onClick={clearChat}
                className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                title="Clear Chat"
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-4 w-4" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" 
                  />
                </svg>
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="hover:bg-white/20 p-2 rounded-lg transition-colors"
                title="Close"
              >
                <svg 
                  xmlns="http://www.w3.org/2000/svg" 
                  className="h-4 w-4" 
                  fill="none" 
                  viewBox="0 0 24 24" 
                  stroke="currentColor"
                >
                  <path 
                    strokeLinecap="round" 
                    strokeLinejoin="round" 
                    strokeWidth={2} 
                    d="M6 18L18 6M6 6l12 12" 
                  />
                </svg>
              </button>
            </div>
          </div>

          {!isMinimized && (
            <>
              {/* Medical Disclaimer */}
              <div className="bg-yellow-50 border-b border-yellow-200 px-4 py-2">
                <p className="text-xs text-yellow-800 flex items-start gap-1">
                  <span>⚠️</span>
                  <span>This assistant provides general health information only. Always consult healthcare professionals for medical advice.</span>
                </p>
              </div>

              {/* Messages Container */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
                {messages.length === 0 && (
                  <div className="text-center py-12">
                    <div className="bg-primary/10 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                      <svg 
                        xmlns="http://www.w3.org/2000/svg" 
                        className="h-10 w-10 text-primary" 
                        fill="none" 
                        viewBox="0 0 24 24" 
                        stroke="currentColor"
                      >
                        <path 
                          strokeLinecap="round" 
                          strokeLinejoin="round" 
                          strokeWidth={2} 
                          d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" 
                        />
                      </svg>
                    </div>
                    <h4 className="font-semibold text-gray-800 mb-2">Hello! I'm your Medical Assistant</h4>
                    <p className="text-sm text-gray-600 px-4">
                      I can help you understand your symptoms, suggest appropriate specialists, and guide you through the appointment booking process.
                    </p>
                    <div className="mt-4 space-y-2">
                      <p className="text-xs text-gray-500">Try asking:</p>
                      <div className="flex flex-wrap gap-2 justify-center">
                        <button
                          onClick={() => setInputMessage("I have a headache")}
                          className="text-xs bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50"
                        >
                          I have a headache
                        </button>
                        <button
                          onClick={() => setInputMessage("Need a skin specialist")}
                          className="text-xs bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50"
                        >
                          Need a skin specialist
                        </button>
                        <button
                          onClick={() => setInputMessage("My child has fever")}
                          className="text-xs bg-white border border-gray-300 rounded-full px-3 py-1 hover:bg-gray-50"
                        >
                          My child has fever
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {messages.map((msg, index) => (
                  <div
                    key={index}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} animate-fadeIn`}
                  >
                    <div
                      className={`max-w-[85%] ${
                        msg.role === "user"
                          ? "bg-primary text-white rounded-2xl rounded-tr-sm"
                          : "bg-white text-gray-800 rounded-2xl rounded-tl-sm border border-gray-200"
                      } px-4 py-3 shadow-sm`}
                    >
                      <p className="text-sm whitespace-pre-wrap">{msg.message}</p>
                      
                      {/* Doctor Suggestion Card */}
                      {msg.suggestedDoctor && (
                        <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-200">
                          <p className="text-xs font-semibold text-blue-900 mb-2">
                            💡 Recommended Doctor:
                          </p>
                          <div className="space-y-1 mb-3">
                            <p className="text-sm font-medium text-blue-800">
                              {msg.suggestedDoctor.name}
                            </p>
                            <p className="text-xs text-blue-700">
                              {msg.suggestedDoctor.speciality} • {msg.suggestedDoctor.experience}
                            </p>
                            <p className="text-xs text-blue-600 italic">
                              "{msg.suggestedDoctor.about}"
                            </p>
                            {msg.suggestedDoctor.fee && (
                              <p className="text-xs text-blue-700 font-medium">
                                Consultation Fee: ₹{msg.suggestedDoctor.fee}
                              </p>
                            )}
                          </div>
                          <button
                            onClick={() => bookAppointment(msg.suggestedDoctor.docId)}
                            className="w-full bg-primary text-white text-xs py-2 rounded-lg hover:bg-blue-700 transition-colors"
                          >
                            Book Appointment
                          </button>
                        </div>
                      )}
                      
                      <p className="text-xs opacity-60 mt-1">
                        {new Date(msg.timestamp).toLocaleTimeString([], { 
                          hour: "2-digit", 
                          minute: "2-digit" 
                        })}
                      </p>
                    </div>
                  </div>
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-white text-gray-800 rounded-2xl rounded-tl-sm px-4 py-3 shadow-sm border border-gray-200">
                      <div className="flex space-x-1">
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                        <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                      </div>
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-gray-200 bg-white rounded-b-2xl">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your health concern..."
                    className="flex-1 px-4 py-2 border border-gray-300 rounded-full focus:outline-none focus:border-primary text-sm"
                    disabled={isLoading}
                  />
                  <button
                    onClick={sendMessage}
                    disabled={!inputMessage.trim() || isLoading}
                    className="bg-primary text-white p-2 rounded-full hover:bg-blue-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <svg 
                      xmlns="http://www.w3.org/2000/svg" 
                      className="h-5 w-5" 
                      fill="none" 
                      viewBox="0 0 24 24" 
                      stroke="currentColor"
                    >
                      <path 
                        strokeLinecap="round" 
                        strokeLinejoin="round" 
                        strokeWidth={2} 
                        d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" 
                      />
                    </svg>
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-2 text-center">
                  Press Enter to send • Shift+Enter for new line
                </p>
              </div>
            </>
          )}
        </div>
      )}

      {/* Custom CSS for animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .animate-fadeIn {
          animation: fadeIn 0.3s ease-out;
        }

        .pulse-animation {
          animation: pulse 2s infinite;
        }

        @keyframes pulse {
          0% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0.7);
          }
          70% {
            box-shadow: 0 0 0 10px rgba(59, 130, 246, 0);
          }
          100% {
            box-shadow: 0 0 0 0 rgba(59, 130, 246, 0);
          }
        }
      `}</style>
    </>
  );
};

export default MedicalChatbot;