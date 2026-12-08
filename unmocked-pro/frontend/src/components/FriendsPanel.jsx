import React, { useState, useEffect, useRef } from 'react';
import { X, Search, UserPlus, Check, XCircle, MessageCircle, Send, Paperclip } from 'lucide-react';
import useAuthStore from '../store/useAuthStore';
import useChatStore from '../store/useChatStore';
import { socket } from '../socket';
import ChatWindow from './ChatWindow';

export default function FriendsPanel() {
  const currentUser = useAuthStore(state => state.user);
  const { 
    isPanelOpen, setPanelOpen, activeTab, setActiveTab, 
    setPendingFriendRequests, incrementUnreadFriendCount,
    activeRoomCode, lobbyMessages, addLobbyMessage, unreadMatchCount,
    unreadByFriend, clearUnreadForFriend, unreadFriendCount,
    showToast
  } = useChatStore();

  const [friends, setFriends] = useState([]);
  const [activeChatFriend, setActiveChatFriend] = useState(null);
  const [onlineStatus, setOnlineStatus] = useState({});
  const [matchChatInput, setMatchChatInput] = useState('');
  const [isUploadingMatch, setIsUploadingMatch] = useState(false);
  
  const matchChatEndRef = useRef(null);
  const matchFileInputRef = useRef(null);

  useEffect(() => {
    if (currentUser?.id) {
      fetchFriends();
    }
  }, [currentUser]);

  useEffect(() => {
    if (isPanelOpen && activeChatFriend) {
      clearUnreadForFriend(activeChatFriend.id);
    }
  }, [isPanelOpen, activeChatFriend]);

  useEffect(() => {
    socket.on('userStatusChanged', ({ userId, status }) => {
      setOnlineStatus(prev => ({ ...prev, [userId]: status === 'online' }));
    });
    
    // Listen for new private messages to increment badge if panel/chat is closed
    const handleNewPrivateMessage = (msg) => {
      if (msg.receiver_id === currentUser.id && (!isPanelOpen || activeChatFriend?.id !== msg.sender_id)) {
        incrementUnreadFriendCount(msg.sender_id);
        
        let displayMessage = msg.message || '';
        if (msg.file_url) {
          if (msg.file_type?.startsWith('image/')) {
            displayMessage = displayMessage ? `📷 Photo: ${displayMessage}` : '📷 Sent a photo';
          } else if (msg.file_type?.startsWith('video/')) {
            displayMessage = displayMessage ? `🎥 Video: ${displayMessage}` : '🎥 Sent a video';
          } else {
            displayMessage = displayMessage ? `📎 File: ${displayMessage}` : `📎 Sent ${msg.file_name || 'a file'}`;
          }
        }

        // Find sender's name and show toast
        const sender = friends.find(f => f.id === msg.sender_id);
        if (sender) {
          showToast(sender.name, displayMessage || 'New message');
        } else {
          showToast('New Message', displayMessage || 'New message');
        }
      }
    };
    
    // Listen for Lobby Chat Messages
    const handleLobbyMessage = (msg) => {
      addLobbyMessage(msg);
      
      const currentStore = useChatStore.getState();
      if (msg.user.id !== currentUser.id && (!currentStore.isPanelOpen || currentStore.activeTab !== 'match')) {
         let displayMessage = msg.text || '';
         if (msg.fileUrl) {
           displayMessage = displayMessage === 'Sent an attachment' ? 'Sent an attachment' : `📎 ${displayMessage}`;
         }
         showToast(`${msg.user.name} (Match)`, displayMessage);
      }
    };

    socket.on('newPrivateMessage', handleNewPrivateMessage);
    socket.on('chatMessage', handleLobbyMessage);

    return () => {
      socket.off('userStatusChanged');
      socket.off('newPrivateMessage', handleNewPrivateMessage);
      socket.off('chatMessage', handleLobbyMessage);
    };
  }, [activeChatFriend, friends, currentUser, isPanelOpen]);

  useEffect(() => {
    if (activeTab === 'match') {
      setTimeout(() => {
        matchChatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [lobbyMessages, activeTab]);

  const fetchFriends = async () => {
    try {
      const res = await fetch(`/api/friends/${currentUser.id}`);
      const data = await res.json();
      setFriends(data);
      setPendingFriendRequests(0); // No more pending requests
    } catch (err) {
      console.error(err);
    }
  };



  const handleSendMatchMessage = (e) => {
    e.preventDefault();
    if (!matchChatInput.trim() || !activeRoomCode) return;
    socket.emit('chatMessage', { code: activeRoomCode, user: currentUser, text: matchChatInput.trim() });
    setMatchChatInput('');
  };

  const handleMatchFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeRoomCode) return;

    setIsUploadingMatch(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await fetch('/api/chat/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (res.ok) {
        socket.emit('chatMessage', {
          code: activeRoomCode,
          user: currentUser,
          text: matchChatInput.trim() || 'Sent an attachment',
          fileUrl: data.fileUrl,
          fileName: data.fileName,
          fileType: data.fileType
        });
        setMatchChatInput('');
      } else {
        alert(data.error || 'Failed to upload file');
      }
    } catch (err) {
      console.error(err);
      alert('Failed to upload file');
    } finally {
      setIsUploadingMatch(false);
      if (matchFileInputRef.current) matchFileInputRef.current.value = '';
    }
  };

  const myFriends = friends; // All users are shown as friends directly

  return (
    <>
      {/* Floating Panel Widget */}
      <div className="unmocked-chat-shell" style={{
        position: 'fixed',
        bottom: isPanelOpen ? '110px' : '-600px',
        right: '30px',
        width: '360px', height: '550px',
        background: 'var(--chat-bg)',
        color: 'var(--chat-ink)',
        border: '1px solid var(--chat-border)',
        borderRadius: '20px',
        zIndex: 9998,
        transition: 'bottom 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s ease, visibility 0.3s',
        opacity: isPanelOpen ? 1 : 0,
        visibility: isPanelOpen ? 'visible' : 'hidden',
        pointerEvents: isPanelOpen ? 'auto' : 'none',
        display: 'flex', flexDirection: 'column',
        boxShadow: 'var(--chat-shadow)',
        overflow: 'hidden'
      }}>
        {activeChatFriend ? (
          <ChatWindow 
            friend={activeChatFriend} 
            onClose={() => setActiveChatFriend(null)} 
            currentUser={currentUser} 
          />
        ) : (
          <>
            {/* Header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--chat-header-border)', background: 'var(--chat-header-bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ margin: 0, color: 'var(--chat-header-ink)', fontSize: '1.15rem', fontWeight: 700, fontFamily: 'inherit', letterSpacing: 'normal' }}>Chat</h2>
              <button onClick={() => setPanelOpen(false)} style={{ background: 'transparent', border: 'none', color: 'var(--chat-header-muted)', cursor: 'pointer', display: 'flex', alignItems: 'center', padding: '4px' }}>
                <X size={22} />
              </button>
            </div>

        {/* Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--chat-border)', background: 'var(--chat-panel-bg)' }}>
          {activeRoomCode && (
            <button 
              onClick={() => setActiveTab('match')}
              style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', color: activeTab === 'match' ? 'var(--chat-accent)' : 'var(--chat-muted)', fontWeight: 'bold', cursor: 'pointer', borderBottom: activeTab === 'match' ? '2px solid var(--chat-accent)' : '2px solid transparent', position: 'relative' }}
            >
              In Match
              {unreadMatchCount > 0 && activeTab !== 'match' && (
                <span style={{ position: 'absolute', top: '8px', right: '16px', background: '#ef4444', color: 'white', borderRadius: '50%', width: '16px', height: '16px', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {unreadMatchCount}
                </span>
              )}
            </button>
          )}
          <button 
            onClick={() => setActiveTab('friends')}
            style={{ flex: 1, padding: '12px', background: 'transparent', border: 'none', color: activeTab === 'friends' ? 'var(--chat-accent)' : 'var(--chat-muted)', fontWeight: 'bold', cursor: 'pointer', borderBottom: activeTab === 'friends' ? '2px solid var(--chat-accent)' : '2px solid transparent', position: 'relative' }}
          >
            Users
            {unreadFriendCount > 0 && activeTab !== 'friends' && (
              <span style={{ position: 'absolute', top: '8px', right: '16px', background: '#ef4444', color: 'white', borderRadius: '50%', width: '16px', height: '16px', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {unreadFriendCount}
              </span>
            )}
          </button>
        </div>

        {/* Content */}
        <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', background: 'var(--chat-bg)' }}>
          
          {/* Match Chat Tab */}
          {activeTab === 'match' && (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
              <div style={{ flex: 1, padding: '16px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {lobbyMessages.length === 0 && <p style={{ color: 'var(--chat-muted)', textAlign: 'center', marginTop: '24px' }}>No messages in match yet.</p>}
                {lobbyMessages.map((msg, idx) => {
                  const isMe = msg.user.id === currentUser.id;
                  return (
                    <div key={idx} style={{ alignSelf: isMe ? 'flex-end' : 'flex-start', maxWidth: '85%' }}>
                      {!isMe && <div style={{ fontSize: '0.75rem', color: 'var(--chat-muted)', marginBottom: '3px', marginLeft: '4px', fontWeight: 600 }}>{msg.user.name}</div>}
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
                        {msg.text && (
                          <div style={{
                            fontStyle: msg.text === 'Sent an attachment' ? 'italic' : 'normal',
                            color: msg.text === 'Sent an attachment' ? (isMe ? 'rgba(255,255,255,0.78)' : 'var(--chat-muted)') : 'inherit',
                            fontSize: msg.text === 'Sent an attachment' ? '0.8rem' : 'inherit'
                          }}>
                            {msg.text}
                          </div>
                        )}
                        {msg.fileUrl && (
                          <div style={{ marginTop: msg.text ? '8px' : '0' }}>
                            {msg.fileType?.startsWith('image/') ? (
                              <img src={msg.fileUrl} alt={msg.fileName} style={{ maxWidth: '100%', borderRadius: '8px' }} />
                            ) : msg.fileType?.startsWith('video/') ? (
                              <video src={msg.fileUrl} controls style={{ maxWidth: '100%', borderRadius: '8px' }} />
                            ) : (
                              <a href={msg.fileUrl} download style={{ display: 'flex', alignItems: 'center', gap: '8px', background: isMe ? 'rgba(255,255,255,0.16)' : 'rgba(78, 115, 85, 0.10)', padding: '8px 12px', borderRadius: '8px', color: 'inherit', textDecoration: 'none', fontSize: '0.8rem' }}>
                                <Paperclip size={14} /> {msg.fileName || 'Download Attachment'}
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
                <div ref={matchChatEndRef} />
              </div>
              
              <input type="file" ref={matchFileInputRef} style={{ display: 'none' }} onChange={handleMatchFileUpload} />
              <form onSubmit={handleSendMatchMessage} style={{ padding: '12px', borderTop: '1px solid var(--chat-border)', display: 'flex', gap: '8px', background: 'var(--chat-panel-bg)', alignItems: 'center' }}>
                <button type="button" onClick={() => matchFileInputRef.current?.click()} disabled={isUploadingMatch} style={{
                  background: 'transparent', border: 'none', color: 'var(--chat-muted)', cursor: isUploadingMatch ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '4px'
                }}>
                  <Paperclip size={19} />
                </button>
                <input
                  type="text"
                  placeholder={isUploadingMatch ? "Uploading..." : "Chat with match..."}
                  value={matchChatInput}
                  onChange={e => setMatchChatInput(e.target.value)}
                  style={{ flex: 1, padding: '9px 14px', background: 'var(--chat-input-bg)', border: '1px solid var(--chat-input-border)', borderRadius: '20px', color: 'var(--chat-ink)', outline: 'none', fontSize: '0.9rem' }}
                />
                <button type="submit" disabled={!matchChatInput.trim()} style={{ background: matchChatInput.trim() ? 'var(--chat-me-bg)' : 'var(--chat-border)', color: matchChatInput.trim() ? '#ffffff' : 'var(--chat-muted)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: matchChatInput.trim() ? 'pointer' : 'not-allowed', flexShrink: 0 }}>
                  <Send size={16} style={{ marginLeft: '2px' }} />
                </button>
              </form>
            </div>
          )}

          {/* Friends Tab */}
          {activeTab === 'friends' && (
            <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {myFriends.length === 0 ? (
                <p style={{ color: 'var(--chat-muted)', textAlign: 'center', marginTop: '24px' }}>No friends yet. Start adding some!</p>
              ) : (
                myFriends.map(friend => (
                  <div key={friend.id} onClick={() => { setActiveChatFriend(friend); clearUnreadForFriend(friend.id); }} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px', background: 'var(--chat-panel-bg)', border: '1px solid var(--chat-border)', borderRadius: '14px', cursor: 'pointer', boxShadow: '0 1px 4px rgba(24, 34, 27, 0.05)', transition: 'transform 0.15s ease' }}>
                    <div style={{ position: 'relative' }}>
                      <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'var(--chat-me-bg)', color: '#ffffff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold' }}>
                        {friend.name.charAt(0).toUpperCase()}
                      </div>
                      <div style={{ position: 'absolute', bottom: 0, right: 0, width: '10px', height: '10px', borderRadius: '50%', background: onlineStatus[friend.id] ? '#22c55e' : '#94a3b8', border: '2px solid var(--chat-panel-bg)' }}></div>
                    </div>
                    <div style={{ flex: 1 }}>
                      <strong style={{ color: 'var(--chat-ink)', display: 'block', fontSize: '0.95rem' }}>{friend.name}</strong>
                      <span style={{ color: onlineStatus[friend.id] ? 'var(--chat-accent)' : 'var(--chat-muted)', fontSize: '0.78rem', fontWeight: onlineStatus[friend.id] ? 600 : 400 }}>{onlineStatus[friend.id] ? 'Online' : 'Offline'}</span>
                    </div>
                    {unreadByFriend[friend.id] > 0 && (
                      <span style={{ background: '#e24a33', color: '#ffffff', borderRadius: '999px', padding: '2px 8px', fontSize: '11px', fontWeight: 'bold' }}>
                        {unreadByFriend[friend.id]}
                      </span>
                    )}
                    <MessageCircle size={19} color="var(--chat-accent)" />
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </>
    )}
  </div>
</>
  );
}
