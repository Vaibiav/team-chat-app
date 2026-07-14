import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import api from '../api/axios';
import { useAuth } from '../context/AuthContext';

// Single socket connection shared for the lifetime of the Chat page.
const SOCKET_URL = process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000';

const Chat = () => {
  const { user, logout } = useAuth();

  const [socket, setSocket] = useState(null);
  const [onlineUserIds, setOnlineUserIds] = useState([]);

  const [users, setUsers] = useState([]); // all other registered users (for 1-to-1 chat)
  const [groups, setGroups] = useState([]); // groups the current user belongs to

  const [activeChat, setActiveChat] = useState(null); // { type: 'group' | 'private', id, name }
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');

  const [newGroupName, setNewGroupName] = useState('');
  const [showGroupForm, setShowGroupForm] = useState(false);

  const messagesEndRef = useRef(null);

  // Set up the socket connection once, when the page mounts.
  useEffect(() => {
    const newSocket = io(SOCKET_URL);
    setSocket(newSocket);

    newSocket.emit('user-online', user.id);

    newSocket.on('online-users', (ids) => setOnlineUserIds(ids));

    return () => newSocket.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Load the list of users and groups once on mount.
  useEffect(() => {
    const fetchInitialData = async () => {
      const [usersRes, groupsRes] = await Promise.all([
        api.get('/auth/users'),
        api.get('/groups'),
      ]);
      setUsers(usersRes.data);
      setGroups(groupsRes.data);
    };
    fetchInitialData();
  }, []);

  // Listen for incoming real-time messages relevant to the active chat.
  useEffect(() => {
    if (!socket) return;

    const handleReceive = (message) => {
      const belongsToActiveChat =
        activeChat &&
        ((activeChat.type === 'group' && message.group === activeChat.id) ||
          (activeChat.type === 'private' &&
            (message.sender._id === activeChat.id || message.sender === activeChat.id)));

      if (belongsToActiveChat) {
        setMessages((prev) => [...prev, message]);
      }
    };

    socket.on('receive-message', handleReceive);
    return () => socket.off('receive-message', handleReceive);
  }, [socket, activeChat]);

  // Auto-scroll to the latest message whenever the message list changes.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Opens a group chat: joins its socket room and loads message history.
  const openGroupChat = async (group) => {
    setActiveChat({ type: 'group', id: group._id, name: group.name });
    socket.emit('join-group', group._id);
    const { data } = await api.get(`/messages/group/${group._id}`);
    setMessages(data);
  };

  // Opens a one-to-one chat and loads message history with that user.
  const openPrivateChat = async (otherUser) => {
    setActiveChat({ type: 'private', id: otherUser._id, name: otherUser.name });
    const { data } = await api.get(`/messages/private/${otherUser._id}`);
    setMessages(data);
  };

  // Sends a message: persists it via REST, then broadcasts it via the socket.
  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !activeChat) return;

    const payload =
      activeChat.type === 'group'
        ? { content: newMessage, groupId: activeChat.id }
        : { content: newMessage, receiverId: activeChat.id };

    const { data: savedMessage } = await api.post('/messages', payload);

    setMessages((prev) => [...prev, savedMessage]);

    socket.emit('send-message', {
      message: savedMessage,
      groupId: activeChat.type === 'group' ? activeChat.id : undefined,
      receiverId: activeChat.type === 'private' ? activeChat.id : undefined,
    });

    setNewMessage('');
  };

  // Creates a new group with the current user as admin + member.
  const handleCreateGroup = async (e) => {
    e.preventDefault();
    if (!newGroupName.trim()) return;

    const { data: createdGroup } = await api.post('/groups', { name: newGroupName });
    setGroups((prev) => [createdGroup, ...prev]);
    setNewGroupName('');
    setShowGroupForm(false);
  };

  const handleLogout = async () => {
    await api.post('/auth/logout');
    logout();
  };

  return (
    <div className="chat-layout">
      {/* Sidebar: groups, users, online status, logout */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <h3>{user.name}</h3>
          <button onClick={handleLogout}>Logout</button>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-section-header">
            <h4>Groups</h4>
            <button onClick={() => setShowGroupForm((prev) => !prev)}>+ New</button>
          </div>

          {showGroupForm && (
            <form onSubmit={handleCreateGroup} className="new-group-form">
              <input
                type="text"
                placeholder="Group name"
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
              />
              <button type="submit">Create</button>
            </form>
          )}

          <ul>
            {groups.map((group) => (
              <li
                key={group._id}
                className={activeChat?.id === group._id ? 'active' : ''}
                onClick={() => openGroupChat(group)}
              >
                # {group.name}
              </li>
            ))}
          </ul>
        </div>

        <div className="sidebar-section">
          <h4>Direct Messages</h4>
          <ul>
            {users.map((u) => (
              <li
                key={u._id}
                className={activeChat?.id === u._id ? 'active' : ''}
                onClick={() => openPrivateChat(u)}
              >
                <span
                  className={`status-dot ${onlineUserIds.includes(u._id) ? 'online' : 'offline'}`}
                />
                {u.name}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Main chat window */}
      <main className="chat-window">
        {activeChat ? (
          <>
            <div className="chat-window-header">
              <h3>{activeChat.type === 'group' ? `# ${activeChat.name}` : activeChat.name}</h3>
            </div>

            <div className="messages-list">
              {messages.map((msg) => (
                <div
                  key={msg._id}
                  className={`message-bubble ${
                    (msg.sender._id || msg.sender) === user.id ? 'own-message' : ''
                  }`}
                >
                  <span className="message-sender">{msg.sender.name || 'You'}</span>
                  <p>{msg.content}</p>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form className="message-input-form" onSubmit={handleSendMessage}>
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
              />
              <button type="submit">Send</button>
            </form>
          </>
        ) : (
          <div className="empty-state">
            <p>Select a group or a user to start chatting</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Chat;
