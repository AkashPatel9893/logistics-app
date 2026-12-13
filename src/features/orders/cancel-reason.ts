/** Cancel reason codes as the customer picked them or Ryno set them. */
const REASON_LABEL: Record<string, string> = {
  NO_DRIVER_ALLOCATED: 'Driver was not allocated',
  CHANGED_MIND: 'Changed my mind',
  BOOKED_BY_MISTAKE: 'Booked by mistake',
  DRIVER_DELAYED: 'Driver was taking too long',
  DRIVER_ASKED_TO_CANCEL: 'Driver asked me to cancel',
  NO_DRIVER_FOUND: 'No driver accepted in time. You were not charged.',
  OTHER: 'Other',
};

/** Why a cancelled order was cancelled, in words; an unknown code is made readable. */
export function cancelReasonText(code: string | null): string | null {
  const text = code?.trim();
  if (!text) return null;
  if (REASON_LABEL[text]) return REASON_LABEL[text];
  if (/^[A-Z0-9_]+$/.test(text)) {
    const words = text.toLowerCase().replace(/_/g, ' ');
    return words.charAt(0).toUpperCase() + words.slice(1);
  }
  return text;
}
