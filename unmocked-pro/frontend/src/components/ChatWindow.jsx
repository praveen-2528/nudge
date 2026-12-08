import React, { useState, useEffect, useRef } from 'react';
import { ArrowLeft, Send, Paperclip } from 'lucide-react';
import { socket } from '../socket';

export default function ChatWindow({ friend, onClose, currentUser }) {
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [friendTyping, setFriendTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    fetchMessages();
    
    // Listen for new private messages
    const handleNewMessage = (msg) => {
      if ((msg.sender_id === friend.id && msg.receiver_id === currentUser.id) || 
          (msg.sender_id === currentUser.id && msg.receiver_id === friend.id)) {
        setMessages(prev => [...prev, msg]);
        scrollToBottom();
      }
    };

    // Listen for typing indicator
    const handleTyping = ({ senderId, isTyping }) => {
      if (senderId === friend.id) {
        setFriendTyping(isTyping);
      }
    };

    socket.on('newPrivateMessage', handleNewMessage);
    socket.on('userTyping', handleTyping);

    return () => {
      socket.off('newPrivateMessage', handleNewMessage);
      socket.off('userTyping', handleTyping);
    };
  }, [friend.id]);

  const fetchMessages = async () => {
    try {
      const res = await fetch(`/api/messages/${currentUser.id}/${friend.id}`);
      const data = await res.json();
      setMessages(data);
      scrollToBottom();
    } catch (err) {
      console.error(err);
    }
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!newMessage.trim()) return;

    socket.emit('privateMessage', {
      senderId: currentUser.id,
      receiverId: friend.id,
      message: newMessage.trim()
    });

    setNewMessage('');
    handleStopTyping();
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);
    
    if (!isTyping) {
      setIsTyping(true);
      socket.emit('typing', { senderId: currentUser.id, receiverId: friend.id, isTyping: true });
    }

    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(handleStopTyping, 2000);
  };

  const handleStopTyping = () => {
    setIsTyping(false);
    socket.emit('typing', { senderId: currentUser.id, receiverId: friend.id, isTyping: false });
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        socket.emit('privateMessage', {
          senderId: currentUser.id,
          receiverId: friend.id,
          message: newMessage.trim() || 'Sent an attachment',
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          fileType: data.fileType
        });
        setNewMessage('');
      } else {
        alert(data.error || 'Failed to upload file');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to upload file');
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div style={{
      flex: 1,
      background: 'var(--chat-bg)',
      color: 'var(--chat-ink)',
      display: 'flex', flexDirection: 'column',
      height: '100%',
      width: '100%'
    }}>
      {/* Header */}
      <div style={{ padding: '16px 18px', borderBottom: '1px solid var(--chat-header-border)', display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--chat-header-bg)' }}>
        <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: 'var(--chat-header-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px', borderRadius: '8px' }} title="Back">
          <ArrowLeft size={20} />
        </button>
        <div style={{ display: 'flex', alignItems: 'center', gap: '11px' }}>
          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: 'var(--chat-me-bg)', color: '#ffffff', border: '1px solid rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '15px' }}>
            {friend.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <strong style={{ color: 'var(--chat-header-ink)', fontSize: '1rem', fontWeight: 700, display: 'block', lineHeight: 1.25 }}>{friend.name}</strong>
            {friendTyping && <span style={{ color: '#9ed6aa', fontSize: '0.76rem' }}>typing...</span>}
          </div>
        </div>
      </div>

      {/* Messages */}
      <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px', background: 'var(--chat-bg)' }}>
        {messages.map((msg, idx) => {
          const isMe = msg.sender_id === currentUser.id;
          return (
            <div key={idx} style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '82%' }}>
              <div style={{
                background: isMe ? 'var(--chat-me-bg)' : 'var(--chat-other-bg)',
                color: isMe ? '#ffffff' : 'var(--chat-ink)',
                border: isMe ? 'none' : '1px solid var(--chat-border)',
                boxShadow: isMe ? '0 2px 6px rgba(59, 97, 68, 0.20)' : '0 1px 3px rgba(24, 34, 27, 0.06)',
                padding: '9px 13px',
                borderRadius: '14px',
                borderBottomRightRadius: isMe ? '3px' : '14px',
                borderBottomLeftRadius: !isMe ? '3px' : '14px',
                fontSize: '0.9rem',
                lineHeight: 1.4
              }}>
                {msg.message && (
                  <div style={{
                    fontStyle: msg.message === 'Sent an attachment' ? 'italic' : 'normal',
                    color: msg.message === 'Sent an attachment' ? (isMe ? 'rgba(255,255,255,0.78)' : 'var(--chat-muted)') : 'inherit',
                    fontSize: msg.message === 'Sent an attachment' ? '0.8rem' : 'inherit'
                  }}>
                    {msg.message}
                  </div>
                )}
                
                {msg.file_url && (
                  <div style={{ marginTop: msg.message ? '8px' : '0' }}>
                    {msg.file_type?.startsWith('image/') ? (
                      <img src={msg.file_url} alt={msg.file_name} style={{ maxWidth: '100%', borderRadius: '8px' }} />
                    ) : msg.file_type?.startsWith('video/') ? (
                      <video src={msg.file_url} controls style={{ maxWidth: '100%', borderRadius: '8px' }} />
                    ) : (
                      <a href={msg.file_url} download style={{ display: 'flex', alignItems: 'center', gap: '8px', background: isMe ? 'rgba(255,255,255,0.16)' : 'rgba(78, 115, 85, 0.10)', padding: '8px 12px', borderRadius: '8px', color: 'inherit', textDecoration: 'none', fontSize: '0.8rem' }}>
                        <Paperclip size={14} /> {msg.file_name || 'Download Attachment'}
                      </a>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
      <form onSubmit={handleSendMessage} style={{ padding: '12px', borderTop: '1px solid var(--chat-border)', display: 'flex', gap: '8px', background: 'var(--chat-panel-bg)', alignItems: 'center' }}>
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={isUploading} style={{
          background: 'transparent', border: 'none', color: 'var(--chat-muted)', cursor: isUploading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px'
        }}>
          <Paperclip size={19} />
        </button>
        <input
          type="text"
          placeholder={isUploading ? "Uploading..." : "Type a message..."}
          value={newMessage}
          onChange={handleTyping}
          style={{
            flex: 1,
            padding: '9px 14px',
            background: 'var(--chat-input-bg)',
            border: '1px solid var(--chat-input-border)',
            borderRadius: '20px',
            color: 'var(--chat-ink)',
            outline: 'none',
            fontSize: '0.9rem'
          }}
        />
        <button type="submit" disabled={!newMessage.trim()} style={{
          background: newMessage.trim() ? 'var(--chat-me-bg)' : 'var(--chat-border)',
          color: newMessage.trim() ? '#ffffff' : 'var(--chat-muted)',
          border: 'none',
          borderRadius: '50%',
          width: '36px', height: '36px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
          flexShrink: 0
        }}>
          <Send size={16} style={{ marginLeft: '2px' }} />
        </button>
      </form>
    </div>
  );
}
