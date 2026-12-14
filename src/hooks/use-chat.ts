import { useCallback } from 'react';
import usePortal from './use-portal';
import type { ChatChannel, ChatMessage } from '../types/portal';

export function channelMessages(channel: ChatChannel | null | undefined): ChatMessage[] {
  if (!channel) return [];
  if (Array.isArray(channel.feed)) {
    return channel.feed.filter((item: any) => item?.type === 'message' && item.data).map((item: any) => item.data);
  }
  return channel.chat_messages ?? channel.messages ?? [];
}

function unwrap(response: any, ...keys: string[]) {
  for (const key of keys) {
    if (response && response[key] !== undefined) return response[key];
  }
  return response;
}

const useChat = () => {
  const { coreRequest } = usePortal();

  const getChannels = useCallback(
    (): Promise<ChatChannel[]> => coreRequest('chat-channels?sort=-created_at', { method: 'GET' }).then((res: any) => unwrap(res, 'chat_channels', 'chatChannels') ?? []),
    [coreRequest]
  );

  const getChannel = useCallback(
    (id: string): Promise<ChatChannel> => coreRequest(`chat-channels/${id}`, { method: 'GET' }).then((res: any) => unwrap(res, 'chat_channel', 'chatChannel')),
    [coreRequest]
  );

  const createChannel = useCallback(
    (data: { name: string; participants: string[] }): Promise<ChatChannel> =>
      coreRequest('chat-channels', { method: 'POST', body: { chatChannel: data } }).then((res: any) => unwrap(res, 'chat_channel', 'chatChannel')),
    [coreRequest]
  );

  const sendMessage = useCallback(
    (channelId: string, content: string): Promise<ChatMessage> =>
      coreRequest('chat-messages', {
        method: 'POST',
        body: { chatMessage: { chat_channel_uuid: channelId, content } },
      }).then((res: any) => unwrap(res, 'chat_message', 'chatMessage')),
    [coreRequest]
  );

  return { getChannels, getChannel, createChannel, sendMessage };
};

export default useChat;
