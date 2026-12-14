import React, { useEffect, useState, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MessageSquare, Send, ArrowLeft, Loader2 } from 'lucide-react';
import useChat, { channelMessages } from '../hooks/use-chat';
import { useAuth } from '../contexts/AuthContext';
import { useSocketCluster } from '../contexts/SocketClusterContext';
import type { ChatChannel, ChatMessage } from '../types/portal';
import { Card } from '../components/ui/Card';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { abbreviateName, formatMessageTime, formatWhatsAppTimestamp } from '../utils/format';

export const ChatPage: React.FC = () => {
  const { channelId } = useParams<{ channelId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscribe } = useSocketCluster();
  const { getChannels, getChannel, sendMessage } = useChat();

  const [channels, setChannels] = useState<ChatChannel[]>([]);
  const [activeChannel, setActiveChannel] = useState<ChatChannel | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingThread, setLoadingThread] = useState(false);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    getChannels()
      .then(setChannels)
      .catch(() => setChannels([]))
      .finally(() => setLoadingList(false));
  }, [getChannels]);

  useEffect(() => {
    if (!channelId) {
      setActiveChannel(null);
      setMessages([]);
      return;
    }
    setLoadingThread(true);
    getChannel(channelId)
      .then((ch) => {
        setActiveChannel(ch);
        setMessages(channelMessages(ch));
      })
      .finally(() => setLoadingThread(false));
  }, [channelId, getChannel]);

  useEffect(() => {
    if (!channelId) return;
    return subscribe(`chat.${channelId}`, (data) => {
      if (data?.chat_message || data?.message || data?.content) {
        getChannel(channelId).then((ch) => {
          setActiveChannel(ch);
          setMessages(channelMessages(ch));
        });
      }
    });
  }, [channelId, subscribe, getChannel]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelId || !draft.trim() || sending) return;
    setSending(true);
    const content = draft.trim();
    setDraft('');
    try {
      const msg = await sendMessage(channelId, content);
      if (msg) setMessages((prev) => [...prev, msg]);
    } catch {
      setDraft(content);
    } finally {
      setSending(false);
    }
  };

  const myUserUuid = user?.user_uuid ?? user?.uuid;

  return (
    <div className="h-[calc(100dvh-5.5rem)] lg:h-[calc(100vh-8rem)] flex gap-4">
      {/* Channels List (hidden on mobile when a channel is open) */}
      <Card className={`${channelId ? 'hidden lg:flex' : 'flex'} w-full lg:w-80 flex-col overflow-hidden shrink-0`}>
        <div className="p-4 border-b border-slate-200 dark:border-slate-800">
          <h1 className="font-bold text-lg">Messages</h1>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-slate-200 dark:divide-slate-800">
          {loadingList ? (
            <LoadingSpinner />
          ) : !channels.length ? (
            <EmptyState icon={<MessageSquare className="w-6 h-6" />} title="No conversations" description="Chats with drivers or support appear here." />
          ) : (
            channels.map((ch) => {
              const cid = ch.uuid ?? ch.id;
              const isSelected = cid === channelId;
              const lastDate = ch.updated_at ? new Date(ch.updated_at) : null;
              const others = ch.participants?.filter((p) => (p.user_uuid ?? p.uuid ?? p.id) !== myUserUuid) ?? [];
              const otherNames = others.map((p) => p.name).filter(Boolean).join(', ');
              const displayTitle = ch.name?.startsWith('Order #') ? ch.name : otherNames || ch.name || 'Conversation';
              const msgs = channelMessages(ch);
              const lastMsg = msgs[msgs.length - 1]?.content;
              return (
                <button
                  key={cid}
                  onClick={() => navigate(`/chat/${cid}`)}
                  className={`w-full p-3.5 sm:p-4 text-left flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors ${
                    isSelected ? 'bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="w-10 h-10 rounded border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center shrink-0">
                    {abbreviateName(displayTitle)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-semibold text-sm truncate">{displayTitle}</p>
                      {lastDate && (
                        <span className="text-[11px] text-slate-400 shrink-0">{formatWhatsAppTimestamp(lastDate)}</span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                      {lastMsg || (ch.name && otherNames && ch.name !== otherNames ? ch.name : 'Tap to open conversation')}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </Card>

      {/* Active Thread */}
      <Card className={`${channelId ? 'flex' : 'hidden lg:flex'} flex-1 flex-col overflow-hidden`}>
        {!channelId ? (
          <div className="flex-1 flex items-center justify-center">
            <EmptyState
              icon={<MessageSquare className="w-6 h-6" />}
              title="Select a conversation"
              description="Choose a chat from the left to view messages."
            />
          </div>
        ) : loadingThread ? (
          <LoadingSpinner label="Loading messages..." />
        ) : (
          <>
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-3">
              <button onClick={() => navigate('/chat')} className="lg:hidden p-1.5 rounded hover:bg-slate-100 dark:hover:bg-slate-800">
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h2 className="font-semibold text-sm truncate">{activeChannel?.name || 'Conversation'}</h2>
                <p className="text-xs text-slate-500 truncate">
                  {activeChannel?.participants?.map((p) => p.name).filter(Boolean).join(', ')}
                </p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m, idx) => {
                const senderId = typeof m.sender === 'string' ? m.sender : m.sender?.user_uuid ?? m.sender?.id;
                const isMine = !!myUserUuid && senderId === myUserUuid;
                return (
                  <div key={m.id ?? idx} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[78%] rounded px-4 py-2.5 text-sm ${
                        isMine
                          ? 'bg-indigo-600 text-white '
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100 '
                      }`}
                    >
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      <p className={`text-[10px] mt-1 ${isMine ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {m.created_at ? formatMessageTime(new Date(m.created_at)) : ''}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={endRef} />
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-slate-200 dark:border-slate-800 flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 px-4 py-2.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={!draft.trim() || sending}
                className="p-2.5 rounded bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white"
              >
                {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>
          </>
        )}
      </Card>
    </div>
  );
};
