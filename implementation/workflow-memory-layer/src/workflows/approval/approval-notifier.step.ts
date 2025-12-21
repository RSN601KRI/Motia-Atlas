/**
 * Approval Notifier Step
 * Sends notifications to approvers and requester
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'ApprovalNotifier',
  type: 'event',
  subscribes: ['approval.routed', 'approval.level1', 'approval.level2', 'approval.level3', 'approval.completed', 'approval.rejected'],
  emits: ['notification.sent'],
  flows: ['approval-flow'],
}

export const handler: Handlers['ApprovalNotifier'] = async (input, { emit, logger, state }) => {
  const { requestId, approvers, level, status, request } = input || {}
  
  logger.info('Sending approval notifications', { requestId, approvers, level, status })

  const notifications: any[] = []

  if (status === 'pending' || !status) {
    // Notify approvers
    for (const approver of approvers || []) {
      const notification = {
        type: 'approval-request',
        recipient: approver,
        subject: `Approval Request ${requestId}`,
        message: `You have a pending approval request: ${request?.description || 'N/A'}`,
        requestId,
        level,
        actionUrl: `/approval/${requestId}`,
        priority: request?.priority || 'normal',
      }
      notifications.push(notification)
    }

    // Notify requester
    if (request?.requesterId) {
      notifications.push({
        type: 'approval-submitted',
        recipient: request.requesterId,
        subject: `Approval Request Submitted: ${requestId}`,
        message: `Your approval request has been submitted and is pending approval`,
        requestId,
      })
    }
  } else if (status === 'approved') {
    // Notify requester of approval
    if (request?.requesterId) {
      notifications.push({
        type: 'approval-approved',
        recipient: request.requesterId,
        subject: `Approval Request Approved: ${requestId}`,
        message: `Your approval request has been approved`,
        requestId,
      })
    }
  } else if (status === 'rejected') {
    // Notify requester of rejection
    if (request?.requesterId) {
      notifications.push({
        type: 'approval-rejected',
        recipient: request.requesterId,
        subject: `Approval Request Rejected: ${requestId}`,
        message: `Your approval request has been rejected`,
        requestId,
      })
    }
  }

  // Store notifications
  state.set(`notifications-${requestId}`, {
    requestId,
    notifications,
    sentAt: new Date().toISOString(),
  })

  // Emit notifications
  for (const notification of notifications) {
    await emit({
      topic: 'notification.sent',
      data: notification,
    })
  }

  logger.info('Notifications sent', { requestId, count: notifications.length })
}

