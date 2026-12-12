import type { TrackingShare } from '@/types/api-models';
import { shareText } from '@/services/native/native';

export async function shareTrackingLink(
  share: TrackingShare,
  senderName: string | null | undefined,
  deliveryOtp: string,
): Promise<void> {
  const intro = senderName?.trim()
    ? `${senderName.trim()} is sending you a package with RYNO.`
    : 'A package is on its way to you with RYNO.';
  const lines = [
    intro,
    `Track it live: ${share.url}`,
    ...(deliveryOtp
      ? [`Delivery code: ${deliveryOtp}. Give it to the driver only when your package arrives.`]
      : []),
  ];
  await shareText(lines.join('\n'));
}
