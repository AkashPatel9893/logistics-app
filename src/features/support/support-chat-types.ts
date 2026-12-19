import type { SupportChatAction, SupportChatSession, SupportLiveHours } from '@/types/api-models';

export interface LiveSupportChat extends SupportChatSession {
  ticketNumber: string;
  channel: 'LIVE_CHAT' | 'TICKET';
  handedOff: boolean;
  agentJoined: boolean;
  liveHours: SupportLiveHours;
  liveHoursLabel: string;
}

export function actionChipKey(
  messageId: string | null,
  action: SupportChatAction,
  index: number,
): string {
  const code = typeof action.payload?.code === 'string' ? action.payload.code : String(index);
  return `${messageId ?? 'draft'}:${action.type}:${code}`;
}
