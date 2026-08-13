export const NOTIFICATION_EVENTS = {
  LEAD_ASSIGNED: 'notification.lead.assigned',
  PROPOSAL_SENT: 'notification.proposal.sent',
  PROPOSAL_ACCEPTED: 'notification.proposal.accepted',
  PROPOSAL_REJECTED: 'notification.proposal.rejected',
} as const;

export interface NotificationEventPayload {
  userId: string;
  title: string;
  message: string;
  type: string;
}
