import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import api from '../utils/api';
import { HiPaperAirplane, HiArrowLeft, HiChat, HiPhotograph, HiX, HiSearch } from 'react-icons/hi';
import { formatDistance } from 'date-fns';

const safeDistance = (d) => { try { return formatDistance(new Date(d), new Date(), { addSuffix: true }); } catch { return ''; } };

export default function Messages() {
  const { id: convId } = useParams();
  const { user }       = useAuth();
  const { getSocket, isOnline } = useSocket();
  const navigate       = useNavigate();
  const qc             = useQueryClient();
  const [text, setText]           = useState('');
  const [messages, setMessages]   = useState([]);
  const [imgFile, setImgFile]     = useState(null);
  const [imgPreview, setImgPreview] = useState(null);
  const [searchQ, setSearchQ]     = useState('');
  const [typing, setTyping]       = useState(false);
  const bottomRef = useRef(null);
  const fileRef   = useRef(null);
  const typingTimer = useRef(null);

  const { data: convData, refetch: refetchConvs } = useQuery({
    queryKey: ['conversations'],
    queryFn:  () => api.get('/messages/conversations').then(r => r.data),
  });

  const { data: msgData } = useQuery({
    queryKey: ['messages', convId],
    queryFn:  () => convId ? api.get(`/messages/${convId}`).then(r => r.data) : null,
    enabled:  !!convId,
  });

  useEffect(() => { if (msgData?.messages) setMessages(msgData.messages); }, [msgData]);

  // Socket listeners
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleMsg = (msg) => {
      if (msg.conversation === convId || msg.conversation?._id === convId) {
        setMessages(p => {
          // Avoid duplicates
          if (p.some(m => m._id === msg._id)) return p;
          return [...p, msg];
        });
      }
      refetchConvs();
    };

    const handleTyping = ({ senderId }) => {
      if (senderId !== user?._id) setTyping(true);
    };
    const handleStopTyping = () => setTyping(false);

    socket.on('new_message', handleMsg);
    socket.on('typing',      handleTyping);
    socket.on('stop_typing', handleStopTyping);

    return () => {
      socket.off('new_message', handleMsg);
      socket.off('typing',      handleTyping);
      socket.off('stop_typing', handleStopTyping);
    };
  }, [convId, getSocket]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { if (convId) api.put(`/messages/${convId}/read`).catch(() => {}); }, [convId]);

  const handleTextChange = (e) => {
    setText(e.target.value);
    const socket = getSocket();
    if (socket && convId) {
      socket.emit('typing', { conversationId: convId, senderId: user?._id });
      clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => socket.emit('stop_typing', { conversationId: convId }), 1500);
    }
  };

  const handleImg = (e) => {
    const f = e.target.files[0];
    if (!f) return;
    setImgFile(f);
    setImgPreview(URL.createObjectURL(f));
  };

  const clearImg = () => { setImgFile(null); setImgPreview(null); if (fileRef.current) fileRef.current.value = ''; };

  const sendMsg = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imgFile) return;
    if (!convId) return;
    const conv  = convData?.conversations?.find(c => c._id === convId);
    const other = conv?.participants?.find(p => p._id !== user._id);
    if (!other) return;
    const localText = text;
    setText(''); clearImg();
    try {
      const fd = new FormData();
      fd.append('text', localText);
      fd.append('receiverId', other._id);
      if (imgFile) fd.append('image', imgFile);
      await api.post(`/messages/${convId}`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      refetchConvs();
    } catch { toast?.error('Failed to send'); setText(localText); }
  };

  const conversations = convData?.conversations || [];
  const filtered = searchQ.trim()
    ? conversations.filter(c => {
        const other = c.participants?.find(p => p._id !== user?._id);
        return other?.username?.toLowerCase().includes(searchQ.toLowerCase());
      })
    : conversations;
  const activeConv = conversations.find(c => c._id === convId);
  const otherUser  = activeConv?.participants?.find(p => p._id !== user?._id);

  return (
    <div className="flex" style={{ height: 'calc(100dvh - 0px)', overflow: 'hidden' }}>

      {/* Conversations sidebar */}
      <div className={`${convId ? 'hidden md:flex' : 'flex'} flex-col w-full md:w-80 flex-shrink-0`}
        style={{ borderRight: '1px solid rgba(255,255,255,0.05)', background: '#0d0d0d' }}>

        <div className="p-4" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
          <h1 className="text-lg font-bold mb-3">Messages</h1>
          <div className="relative">
            <HiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/30" />
            <input value={searchQ} onChange={e => setSearchQ(e.target.value)}
              placeholder="Search conversations..." className="input pl-10 text-sm py-2.5" />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto no-scrollbar">
          {filtered.length === 0 && (
            <div className="flex flex-col items-center justify-center h-48 gap-3">
              <HiChat className="w-10 h-10 text-white/10" />
              <p className="text-white/30 text-sm">{searchQ ? 'No results' : 'No conversations yet'}</p>
            </div>
          )}
          {filtered.map(c => {
            const other   = c.participants?.find(p => p._id !== user?._id);
            const online  = isOnline(other?._id);
            const isActive = c._id === convId;
            return (
              <button key={c._id} onClick={() => navigate(`/messages/${c._id}`)}
                className="w-full flex items-center gap-3 px-4 py-3.5 text-left transition-colors"
                style={{ background: isActive ? 'rgba(255,255,255,0.04)' : 'transparent' }}
                onMouseEnter={e => { if (!isActive) e.currentTarget.style.background = 'rgba(255,255,255,0.02)'; }}
                onMouseLeave={e => { if (!isActive) e.currentTarget.style.background = 'transparent'; }}>
                <div className="relative flex-shrink-0">
                  <img src={other?.avatar} alt="" className="w-11 h-11 rounded-full object-cover" loading="lazy" />
                  {online && <span className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-[#0d0d0d]" />}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{other?.username}</p>
                  <p className="text-xs text-white/30 truncate">
                    {c.lastMessage?.image ? 'Sent a photo' : c.lastMessage?.text || 'Start chatting...'}
                  </p>
                </div>
                {online && <span className="text-[10px] text-green-400 flex-shrink-0">online</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Chat area */}
      {convId ? (
        <div className="flex-1 flex flex-col min-w-0" style={{ background: '#0a0a0a' }}>
          {/* Header */}
          <div className="flex items-center gap-3 px-4 py-3 flex-shrink-0"
            style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', background: '#0d0d0d' }}>
            <button onClick={() => navigate('/messages')} className="md:hidden p-1.5 text-white/40 hover:text-white">
              <HiArrowLeft className="w-5 h-5" />
            </button>
            {otherUser && (
              <Link to={`/profile/${otherUser.username}`} className="flex items-center gap-3 flex-1 min-w-0">
                <div className="relative">
                  <img src={otherUser.avatar} alt="" className="w-9 h-9 rounded-full object-cover" />
                  {isOnline(otherUser._id) && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 rounded-full border-2 border-[#0d0d0d]" />}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm">{otherUser.username}</p>
                  <p className="text-xs text-white/30">
                    {typing ? <span className="text-brand">typing...</span> : isOnline(otherUser._id) ? 'Online now' : 'Offline'}
                  </p>
                </div>
              </Link>
            )}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-2 no-scrollbar">
            {messages.length === 0 && (
              <div className="flex flex-col items-center justify-center h-full gap-3">
                <HiChat className="w-12 h-12 text-white/10" />
                <p className="text-white/25 text-sm">Send a message to start chatting</p>
              </div>
            )}
            {messages.map((m, i) => {
              const isMine = (m.sender?._id || m.sender) === user?._id;
              const showAvatar = !isMine && (i === 0 || (messages[i-1]?.sender?._id||messages[i-1]?.sender) !== (m.sender?._id||m.sender));
              return (
                <div key={m._id || i} className={`flex items-end gap-2 ${isMine ? 'justify-end' : 'justify-start'}`}>
                  {!isMine && (
                    <img src={m.sender?.avatar || otherUser?.avatar} alt=""
                      className={`w-6 h-6 rounded-full object-cover flex-shrink-0 ${showAvatar ? '' : 'opacity-0'}`} />
                  )}
                  <div className={`max-w-[72%] rounded-2xl overflow-hidden ${
                    isMine ? 'bg-brand text-white rounded-br-md' : 'rounded-bl-md'
                  }`}
                    style={!isMine ? { background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.05)' } : {}}>
                    {m.image?.url && <img src={m.image.url} alt="" className="max-w-full block" loading="lazy" />}
                    {m.text && <p className="px-4 py-2.5 text-sm">{m.text}</p>}
                    <p className={`px-4 pb-2 text-[10px] ${isMine ? 'text-white/50' : 'text-white/25'} ${m.text ? '-mt-1' : 'pt-1'}`}>
                      {safeDistance(m.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}
            <div ref={bottomRef} />
          </div>

          {/* Image preview */}
          {imgPreview && (
            <div className="px-4 pt-2 flex-shrink-0">
              <div className="relative inline-block">
                <img src={imgPreview} alt="" className="h-16 rounded-xl object-cover" />
                <button onClick={clearImg}
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-white text-xs">
                  ×
                </button>
              </div>
            </div>
          )}

          {/* Input */}
          <form onSubmit={sendMsg}
            className="flex gap-2 items-end p-4 flex-shrink-0"
            style={{ borderTop: '1px solid rgba(255,255,255,0.05)' }}>
            <button type="button" onClick={() => fileRef.current?.click()}
              className="text-white/30 hover:text-white transition-colors p-2.5 rounded-xl hover:bg-white/5 flex-shrink-0">
              <HiPhotograph className="w-5 h-5" />
            </button>
            <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImg} />
            <input value={text} onChange={handleTextChange}
              placeholder="Message..." className="input flex-1 py-3" onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(e); } }} />
            <button type="submit" disabled={!text.trim() && !imgFile}
              className="btn-primary px-4 py-3 flex-shrink-0 disabled:opacity-30">
              <HiPaperAirplane className="w-5 h-5" />
            </button>
          </form>
        </div>
      ) : (
        <div className="hidden md:flex flex-1 items-center justify-center">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl mb-4" style={{ background: 'rgba(255,255,255,0.04)' }}>
              <HiChat className="w-8 h-8 text-white/20" />
            </div>
            <p className="text-white/40 font-medium">Select a conversation</p>
            <p className="text-white/20 text-sm mt-1">Choose from your existing chats</p>
          </div>
        </div>
      )}
    </div>
  );
}
