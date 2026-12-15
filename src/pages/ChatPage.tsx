import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { MessageSquare, SendHorizontal, ChevronLeft, ChevronRight, Package } from 'lucide-react';
import useChat, { channelMessages } from '../hooks/use-chat';
import { useAuth } from '../contexts/AuthContext';
import { useSocketCluster } from '../contexts/SocketClusterContext';
import type { ChatChannel, ChatMessage } from '../types/portal';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';
import { EmptyState } from '../components/ui/EmptyState';
import { ChatAvatar } from '../components/ui/ChatAvatar';
import { formatDayDivider, formatMessageTime, formatWhatsAppTimestamp } from '../utils/format';

const QUICK_REPLIES = ["📍 I'm at the entrance", '🔔 Ring gate buzzer #42', "⚡ What's your ETA?", '🚪 Please leave at door'];
const GROUP_GAP_MS = 5 * 60 * 1000;
const POLL_MS = 8000;
const INPUT_MIN_HEIGHT = 44;
const INPUT_MAX_HEIGHT = 120;

type FeedItem =
  | { kind: 'divider'; date: Date; key: string }
  | { kind: 'message'; message: ChatMessage; key: string; senderId?: string; groupStart: boolean; groupEnd: boolean };

function senderOf(message: ChatMessage): string | undefined {
  return message.sender_uuid ?? (typeof message.sender === 'object' ? message.sender?.id : message.sender);
}

function buildFeed(messages: ChatMessage[]): FeedItem[] {
  const result: FeedItem[] = [];
  let lastDateKey: string | null = null;
  let previous: (FeedItem & { kind: 'message' }) | null = null;

  messages.forEach((message, index) => {
    const date = new Date(message.created_at);
    const dateKey = date.toDateString();
    const newDay = dateKey !== lastDateKey;
    if (newDay) {
      result.push({ kind: 'divider', date, key: `divider-${dateKey}` });
      lastDateKey = dateKey;
    }
    const senderId = senderOf(message);
    const continues =
      !newDay &&
      previous !== null &&
      previous.senderId === senderId &&
      date.getTime() - new Date(previous.message.created_at).getTime() < GROUP_GAP_MS;
    if (previous) previous.groupEnd = !continues;
    const item = { kind: 'message' as const, message, key: message.id ?? `m-${index}`, senderId, groupStart: !continues, groupEnd: true };
    result.push(item);
    previous = item;
  });

  return result;
}

const isDesktop = () => window.matchMedia('(min-width: 1024px)').matches;

// On phones the open conversation covers the whole screen; sizing it to the visual viewport keeps
// the input bar above the on-screen keyboard (iOS Safari does not shrink 100dvh for the keyboard).
function useVisualViewportBox(active: boolean) {
  const [box, setBox] = useState<{ height: number; top: number } | null>(null);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) {
      setBox(null);
      return;
    }
    const update = () => setBox(isDesktop() ? null : { height: vv.height, top: vv.offsetTop });
    update();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [active]);

  return box;
}

export const ChatPage: React.FC = () => {
  const { channelId } = useParams<{ channelId?: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { subscribe } = useSocketCluster();
  const { getChannels, getChannel, sendMessage, currentParticipant, otherParticipant } = useChat();
  const myUserUuid = user?.user_uuid ?? user?.uuid;

  const [channels, setChannels] = useState<ChatChannel[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [channel, setChannel] = useState<ChatChannel | null>(null);
  const [threadError, setThreadError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const viewportBox = useVisualViewportBox(!!channelId);

  const loadChannels = useCallback(() => {
    getChannels()
      .then((data) => {
        setListError(null);
        setChannels(Array.isArray(data) ? data.filter((c) => otherParticipant(c, myUserUuid)) : []);
      })
      .catch((err: any) => setListError(err?.message ?? "Couldn't load your messages. Try again in a moment."));
  }, [getChannels, otherParticipant, myUserUuid]);

  useEffect(loadChannels, [loadChannels, channelId]);

  const reloadThread = useCallback(() => {
    if (!channelId) return;
    getChannel(channelId)
      .then((ch) => {
        setThreadError(null);
        setChannel(ch);
      })
      .catch((err: any) => setThreadError(err?.message ?? 'Failed to load this conversation.'));
  }, [channelId, getChannel]);

  useEffect(() => {
    setChannel(null);
    setThreadError(null);
    setDraft('');
    if (!channelId) return;
    reloadThread();
    const timer = setInterval(reloadThread, POLL_MS);
    return () => clearInterval(timer);
  }, [channelId, reloadThread]);

  useEffect(() => {
    if (!channelId) return;
    return subscribe(`chat.${channelId}`, (data) => {
      if (data?.chat_message || data?.message || data?.content) reloadThread();
    });
  }, [channelId, subscribe, reloadThread]);

  const me = channel ? currentParticipant(channel, myUserUuid) : undefined;
  const them = channel ? otherParticipant(channel, myUserUuid) : undefined;
  const myId = me ? me.uuid ?? me.id : undefined;
  const firstName = them?.name?.split(' ')[0];
  const feed = useMemo(() => buildFeed(channelMessages(channel)), [channel]);

  useLayoutEffect(() => {
    const el = feedRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [feed.length, viewportBox?.height]);

  const resizeInput = () => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(Math.max(INPUT_MIN_HEIGHT, el.scrollHeight), INPUT_MAX_HEIGHT)}px`;
  };

  useLayoutEffect(resizeInput, [draft]);

  const handleSend = async () => {
    const content = draft.trim();
    if (!channelId || !channel || !content || sending) return;
    if (!me) {
      setThreadError("You're not a participant in this conversation.");
      return;
    }
    setSending(true);
    setDraft('');
    try {
      await sendMessage(channelId, content, myId);
      reloadThread();
    } catch (err: any) {
      setDraft(content);
      setThreadError(err?.message ?? 'Failed to send your message.');
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // On touch keyboards Enter adds a new line, like the mobile app; with a physical keyboard it sends.
    if (e.key === 'Enter' && !e.shiftKey && window.matchMedia('(pointer: fine)').matches) {
      e.preventDefault();
      void handleSend();
    }
  };

  const canSend = !!draft.trim() && !sending;

  return (
    <div className="h-[calc(100dvh-5.625rem)] sm:h-[calc(100dvh-6rem)] lg:h-[calc(100dvh-8rem)] flex gap-4">
      {/* Conversation list: the whole page on phones, a side column on desktop */}
      <section
        className={`${channelId ? 'hidden lg:flex' : 'flex'} w-full lg:w-80 shrink-0 flex-col min-h-0 lg:rounded lg:border lg:border-slate-200/80 lg:dark:border-slate-800 lg:bg-white/90 lg:dark:bg-[#131b2e]/90 lg:shadow-sm lg:overflow-hidden`}
      >
        <div className="px-1.5 pt-2 pb-4 lg:p-4 lg:border-b lg:border-slate-200 lg:dark:border-slate-800">
          <h1 className="text-[26px] leading-8 lg:text-lg lg:leading-normal font-bold text-slate-900 dark:text-white">Messages</h1>
          <p className="text-[13px] font-medium text-slate-500 dark:text-slate-400">Direct communication with your couriers</p>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain lg:px-1.5 lg:py-1.5">
          {listError && (
            <div className="mx-1.5 mb-3 p-3 rounded border border-rose-500/25 bg-rose-500/10 text-[13px] text-rose-600 dark:text-rose-400">
              {listError}
            </div>
          )}

          {!channels && !listError && <LoadingSpinner label="Loading conversations…" />}

          {channels && channels.length === 0 && (
            <div className="flex flex-col items-center text-center gap-3 py-14 px-5">
              <div className="w-[60px] h-[60px] rounded-full bg-indigo-500/15 flex items-center justify-center mb-1">
                <MessageSquare className="w-6 h-6 text-indigo-500" />
              </div>
              <p className="text-[17px] font-bold text-slate-900 dark:text-white">No messages yet</p>
              <p className="text-[13px] leading-[18px] text-slate-500 dark:text-slate-400 max-w-[280px]">
                When a courier is assigned to your delivery, you can message them directly from here or the live tracking map.
              </p>
              <button
                onClick={() => navigate('/orders')}
                className="mt-2.5 inline-flex items-center gap-2 px-4 py-2.5 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold"
              >
                <Package className="w-4 h-4" />
                View Active Deliveries
              </button>
            </div>
          )}

          {channels && channels.length > 0 && (
            <ul className="divide-y divide-slate-200 dark:divide-slate-800/80 pb-6 lg:pb-0">
              {channels.map((item) => {
                const cid = item.uuid ?? item.id;
                const other = otherParticipant(item, myUserUuid);
                const mine = currentParticipant(item, myUserUuid);
                const messages = channelMessages(item);
                const last = messages[messages.length - 1] ?? item.last_message;
                const hasUnread = !!item.unread_count;
                const lastAt = last?.created_at ?? item.updated_at ?? item.created_at;
                let preview = 'No messages yet';
                if (last?.content) {
                  const isMine = mine ? senderOf(last) === (mine.uuid ?? mine.id) : false;
                  preview = isMine ? `You: ${last.content}` : last.content;
                }

                return (
                  <li key={cid} className="py-1">
                    <button
                      onClick={() => navigate(`/chat/${cid}`)}
                      className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-xl text-left transition-colors active:bg-slate-100 dark:active:bg-slate-800/60 lg:hover:bg-slate-100 lg:dark:hover:bg-slate-800/50 ${
                        cid === channelId ? 'bg-indigo-500/10' : ''
                      }`}
                    >
                      <ChatAvatar participant={other} size="lg" />
                      <div className="min-w-0 flex-1 flex flex-col gap-[3px]">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`truncate text-[15px] leading-5 text-slate-900 dark:text-white ${hasUnread ? 'font-bold' : 'font-semibold'}`}>
                            {other?.name ?? item.name ?? 'Courier'}
                          </span>
                          {lastAt && (
                            <span className={`shrink-0 text-[11px] ${hasUnread ? 'text-indigo-500 font-semibold' : 'text-slate-400'}`}>
                              {formatWhatsAppTimestamp(new Date(lastAt))}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex-1 truncate text-[13px] leading-[18px] ${
                              hasUnread ? 'text-slate-900 dark:text-white font-medium' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {preview}
                          </span>
                          {hasUnread && (
                            <span className="min-w-[18px] h-[18px] px-[5px] rounded-full bg-indigo-600 text-white text-[10px] font-bold flex items-center justify-center">
                              {item.unread_count}
                            </span>
                          )}
                        </div>
                      </div>
                      <ChevronRight className="w-3 h-3 shrink-0 text-slate-400" />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>

      {/* Desktop placeholder when no conversation is open */}
      {!channelId && (
        <div className="hidden lg:flex flex-1 items-center justify-center rounded border border-slate-200/80 dark:border-slate-800 bg-white/90 dark:bg-[#131b2e]/90 shadow-sm">
          <EmptyState
            icon={<MessageSquare className="w-6 h-6" />}
            title="Select a conversation"
            description="Choose a chat from the left to view messages."
          />
        </div>
      )}

      {/* Open conversation: full screen on phones (covers the tab bar), a pane on desktop */}
      {channelId && (
        <section
          style={viewportBox ? { height: viewportBox.height, top: viewportBox.top } : undefined}
          className="fixed inset-x-0 top-0 h-[100dvh] z-40 flex flex-col bg-slate-50 dark:bg-[#0b101b] lg:static lg:h-auto lg:z-auto lg:flex-1 lg:min-w-0 lg:rounded lg:border lg:border-slate-200/80 lg:dark:border-slate-800 lg:shadow-sm lg:overflow-hidden"
        >
          <header className="flex items-center gap-2 px-2 pb-2.5 pt-[calc(env(safe-area-inset-top)+0.5rem)] lg:pt-2.5 bg-white dark:bg-[#0f1626] border-b border-slate-200 dark:border-slate-800">
            <button
              onClick={() => navigate('/chat')}
              aria-label="Back"
              className="w-10 h-10 flex items-center justify-center rounded-full text-slate-900 dark:text-white active:opacity-60 lg:hidden"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <ChatAvatar participant={them} size="md" />
            <div className="min-w-0 flex-1 ml-1">
              <p className="truncate text-base leading-[22px] font-bold text-slate-900 dark:text-white">{them?.name ?? channel?.name ?? 'Courier'}</p>
              <p className={`text-xs leading-4 font-medium ${them?.is_online ? 'text-emerald-500' : 'text-slate-500 dark:text-slate-400'}`}>
                {them?.is_online ? '● Online now' : 'Assigned Courier'}
              </p>
            </div>
          </header>

          {threadError && <p className="px-4 pt-2 text-sm text-rose-600 dark:text-rose-400">{threadError}</p>}

          <div ref={feedRef} className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-3.5 py-4 flex flex-col">
            <div className="mt-auto">
              {!channel && !threadError && <LoadingSpinner label="Loading messages…" />}

              {channel && feed.length === 0 && (
                <div className="flex flex-col items-center gap-2.5 pb-6 text-center">
                  <ChatAvatar participant={them} size="lg" showPresence={false} />
                  <p className="text-sm leading-5 text-slate-600 dark:text-slate-300">
                    Send a message to coordinate with {firstName ?? 'your courier'}.
                  </p>
                </div>
              )}

              {feed.map((item) => {
                if (item.kind === 'divider') {
                  return (
                    <p key={item.key} className="text-xs font-semibold text-center text-slate-400 mt-4 mb-1.5">
                      {formatDayDivider(item.date)}
                    </p>
                  );
                }

                const isMine = !!myId && item.senderId === myId;
                const bubbleShape = isMine
                  ? `${item.groupEnd ? 'rounded-br-[4px]' : ''} ${item.groupStart ? '' : 'rounded-tr-[6px]'}`
                  : `${item.groupEnd ? 'rounded-bl-[4px]' : ''} ${item.groupStart ? '' : 'rounded-tl-[6px]'}`;

                return (
                  <div
                    key={item.key}
                    className={`flex items-end ${isMine ? 'justify-end' : 'justify-start'} ${item.groupStart ? 'mt-3' : 'mt-0.5'}`}
                  >
                    {!isMine && (
                      <div className="w-8 mr-2 mb-[18px] shrink-0">
                        {item.groupEnd && <ChatAvatar participant={them} size="sm" showPresence={false} />}
                      </div>
                    )}
                    <div className={`max-w-[80%] flex flex-col ${isMine ? 'items-end' : 'items-start'}`}>
                      <div
                        className={`rounded-[18px] px-3.5 py-2.5 ${bubbleShape} ${
                          isMine
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white dark:bg-[#131b2e] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {!!item.message.content && (
                          <p className="text-[15px] leading-[21px] whitespace-pre-wrap break-words">{item.message.content}</p>
                        )}
                      </div>
                      {item.groupEnd && item.message.created_at && (
                        <span className="text-[11px] text-slate-400 mt-1 mx-1">{formatMessageTime(new Date(item.message.created_at))}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white dark:bg-[#0f1626] border-t border-slate-200 dark:border-slate-800 py-1.5 px-2">
            <div className="flex gap-2 px-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {QUICK_REPLIES.map((reply) => (
                <button
                  key={reply}
                  type="button"
                  onClick={() => {
                    setDraft(reply);
                    inputRef.current?.focus();
                  }}
                  className="shrink-0 px-3 py-1.5 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131b2e] text-xs font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap active:opacity-70"
                >
                  {reply}
                </button>
              ))}
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void handleSend();
            }}
            className="flex items-end gap-2 px-3 pt-2.5 pb-[calc(env(safe-area-inset-bottom)+0.625rem)] lg:pb-2.5 bg-white dark:bg-[#0f1626]"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={`Message ${firstName ?? 'courier'}...`}
              className="flex-1 resize-none rounded-[22px] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#131b2e] px-4 py-[11px] text-base lg:text-[15px] leading-5 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              style={{ minHeight: INPUT_MIN_HEIGHT, maxHeight: INPUT_MAX_HEIGHT }}
            />
            <button
              type="submit"
              disabled={!canSend}
              aria-label="Send message"
              className={`w-11 h-11 shrink-0 rounded-full flex items-center justify-center transition-colors ${
                canSend ? 'bg-indigo-600 text-white active:opacity-80' : 'bg-slate-100 dark:bg-[#131b2e] text-slate-400'
              }`}
            >
              <SendHorizontal className="w-[18px] h-[18px]" />
            </button>
          </form>
        </section>
      )}
    </div>
  );
};
