/**
 * Notification Manager Step
 * Manages all notifications across the system
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'NotificationManager',
  type: 'event',
  subscribes: [
    'order.completed',
    'order.failed',
    'payment.completed',
    'payment.failed',
    'approval.completed',
    'approval.rejected',
    'notification.sent',
    'error.resolved',
  ],
  emits: [
    'notification.email-sent',
    'notification.sms-sent',
    'notification.push-sent',
    'notification.all-sent',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['NotificationManager'] = async (input, { emit, logger, state }) => {
  const { 
    executionId, 
    orderId, 
    paymentId, 
    requestId,
    userId,
    type,
    subject,
    message,
  } = input || {}
  
  logger.info('Managing notifications', { executionId, type, userId })

  const notifications: any[] = []
  const notificationId = `NOTIF-${Date.now()}-${Math.random().toString(36).substring(7)}`

  // Determine notification channels based on type and priority
  const channels = determineChannels(type, input.priority || 'normal')

  // Create notifications for each channel
  for (const channel of channels) {
    const notification = {
      notificationId: `${notificationId}-${channel}`,
      channel,
      recipient: userId || input.customerId || input.requesterId,
      subject: subject || getDefaultSubject(type, input),
      message: message || getDefaultMessage(type, input),
      type,
      metadata: {
        executionId,
        orderId,
        paymentId,
        requestId,
        timestamp: new Date().toISOString(),
      },
    }

    notifications.push(notification)

    // Send notification via channel
    try {
      switch (channel) {
        case 'email':
          await sendEmail(notification)
          await emit({
            topic: 'notification.email-sent',
            data: notification,
          })
          break

        case 'sms':
          await sendSMS(notification)
          await emit({
            topic: 'notification.sms-sent',
            data: notification,
          })
          break

        case 'push':
          await sendPush(notification)
          await emit({
            topic: 'notification.push-sent',
            data: notification,
          })
          break
      }
    } catch (error) {
      logger.error(`Failed to send ${channel} notification`, { error, notification })
      // Continue with other channels
    }
  }

  // Store notifications
  state.set(`notifications-${notificationId}`, {
    notificationId,
    notifications,
    sentAt: new Date().toISOString(),
  })

  await emit({
    topic: 'notification.all-sent',
    data: {
      notificationId,
      notifications,
      channels,
    },
  })

  logger.info('Notifications sent', { notificationId, count: notifications.length, channels })
}

function determineChannels(type: string, priority: string): string[] {
  const channels: string[] = []

  // Critical/urgent always get all channels
  if (priority === 'critical' || priority === 'urgent') {
    return ['email', 'sms', 'push']
  }

  // Order notifications
  if (type?.includes('order')) {
    channels.push('email')
    if (priority === 'high') {
      channels.push('push')
    }
  }

  // Payment notifications
  if (type?.includes('payment')) {
    channels.push('email', 'sms')
  }

  // Approval notifications
  if (type?.includes('approval')) {
    channels.push('email', 'push')
  }

  // Error notifications
  if (type?.includes('error')) {
    channels.push('email')
    if (priority === 'high') {
      channels.push('sms')
    }
  }

  // Default to email
  if (channels.length === 0) {
    channels.push('email')
  }

  return channels
}

function getDefaultSubject(type: string, input: any): string {
  if (type?.includes('order')) {
    return `Order ${input.orderId} ${input.status || 'Updated'}`
  }
  if (type?.includes('payment')) {
    return `Payment ${input.paymentId} ${input.status || 'Processed'}`
  }
  if (type?.includes('approval')) {
    return `Approval Request ${input.requestId} ${input.status || 'Updated'}`
  }
  return 'Notification'
}

function getDefaultMessage(type: string, input: any): string {
  if (type?.includes('order')) {
    return `Your order ${input.orderId} has been ${input.status || 'processed'}`
  }
  if (type?.includes('payment')) {
    return `Your payment of $${input.amount} has been ${input.status || 'processed'}`
  }
  if (type?.includes('approval')) {
    return `Your approval request ${input.requestId} has been ${input.status || 'processed'}`
  }
  return 'You have a new notification'
}

async function sendEmail(notification: any): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 100))
  // Simulate email sending
}

async function sendSMS(notification: any): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 150))
  // Simulate SMS sending
}

async function sendPush(notification: any): Promise<void> {
  await new Promise(resolve => setTimeout(resolve, 50))
  // Simulate push notification
}

