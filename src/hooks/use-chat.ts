import { useCallback } from 'react';
import usePortal from './use-portal';
import type { ChatChannel, ChatMessage, ChatParticipant } from '../types/portal';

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

  const currentParticipant = useCallback(
    (channel: ChatChannel, userUuid?: string): ChatParticipant | undefined =>
      channel.participants?.find((p) => p.user_uuid === userUuid),
    []
  );

  // Never falls back to the customer themselves: a room where they are alone has no "other side".
  const otherParticipant = useCallback(
    (channel: ChatChannel, userUuid?: string): ChatParticipant | undefined =>
      channel.participants?.find((p) => p.user_uuid !== userUuid),
    []
  );

  // sender_uuid is the sender's chat participant id, not their user uuid.
  const sendMessage = useCallback(
    (channelId: string, content: string, senderParticipantId?: string): Promise<ChatMessage> =>
      coreRequest('chat-messages', {
        method: 'POST',
        body: {
          chatMessage: {
            chat_channel_uuid: channelId,
            content,
            ...(senderParticipantId ? { sender_uuid: senderParticipantId } : {}),
          },
        },
      }).then((res: any) => unwrap(res, 'chat_message', 'chatMessage')),
    [coreRequest]
  );

  return { getChannels, getChannel, createChannel, sendMessage, currentParticipant, otherParticipant };
};

export default useChat;
