import React, { useState, useRef, useEffect } from 'react';
import './AIChatbot.css';

const AIChatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hi there! I'm your Travel AI Assistant. 🤖\nAsk me about flights, buses, cabs, or routes!", isBot: true }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);

  const toggleChat = () => setIsOpen(!isOpen);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const userMsg = inputText.trim();
    setMessages(prev => [...prev, { text: userMsg, isBot: false }]);
    setInputText('');
    setIsTyping(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: userMsg }),
      });

      if (response.ok) {
        const data = await response.json();
        setTimeout(() => {
          setMessages(prev => [...prev, { text: data.reply, isBot: true }]);
          setIsTyping(false);
          
          if (data.type) {
            const event = new CustomEvent('ai_search_command', { detail: data });
            window.dispatchEvent(event);
            
            if (window.location.pathname !== '/') {
                 window.location.href = '/'; 
            }
          }
        }, 600); // Small delay to simulate "thinking"
      } else {
        throw new Error('API Error');
      }
    } catch (error) {
      console.error('Chat error:', error);
      setTimeout(() => {
        setMessages(prev => [...prev, { 
          text: "Sorry, I'm having trouble connecting to my brain right now. Please try again later.", 
          isBot: true 
        }]);
        setIsTyping(false);
      }, 600);
    }
  };

  return (
    <div className={`ai-chatbot-container ${isOpen ? 'open' : ''}`}>
      {isOpen ? (
        <div className="ai-chat-window">
          <div className="ai-chat-header" onClick={toggleChat}>
            <div className="ai-chat-title">
              <span className="ai-icon">✨</span> Ask Travel AI
            </div>
            <button className="ai-close-btn">&times;</button>
          </div>
          
          <div className="ai-chat-messages">
            {messages.map((msg, index) => (
              <div key={index} className={`ai-message ${msg.isBot ? 'bot' : 'user'}`}>
                {msg.isBot && <div className="ai-avatar">🤖</div>}
                <div className="ai-message-bubble">
                  {/* Handle newlines in text */}
                  {msg.text.split('\n').map((line, i) => (
                    <span key={i}>
                      {line}
                      <br/>
                    </span>
                  ))}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="ai-message bot">
                <div className="ai-avatar">🤖</div>
                <div className="ai-message-bubble typing-indicator">
                  <span></span><span></span><span></span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form className="ai-chat-input-area" onSubmit={handleSendMessage}>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask me anything..."
              className="ai-chat-input"
              disabled={isTyping}
            />
            <button type="submit" className="ai-send-btn" disabled={!inputText.trim() || isTyping}>
               ➤ 
            </button>
          </form>
        </div>
      ) : (
        <button className="ai-chat-toggle-btn" onClick={toggleChat}>
          <span className="ai-sparkle">✨</span> Ask Travel AI
        </button>
      )}
    </div>
  );
};

export default AIChatbot;
