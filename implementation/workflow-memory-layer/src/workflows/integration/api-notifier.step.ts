/**
 * API Notifier Step
 * Sends notifications about API orchestration results
 */

import type { EventConfig, Handlers } from 'motia'

export const config: EventConfig = {
  name: 'APINotifier',
  type: 'event',
  subscribes: ['orchestration.complete'],
  emits: ['notification.sent'],
  flows: ['integration-flow'],
}

export const handler: Handlers['APINotifier'] = async (input, { emit, logger, state }) => {
  const { orchestrationId, summary, duration } = input || {}
  
  logger.info('Sending API orchestration notifications', { orchestrationId, summary })

  const notifications: any[] = []

  // Success notification
  if (summary.successRate === 100) {
    notifications.push({
      type: 'orchestration-success',
      subject: `API Orchestration Completed Successfully`,
      message: `All ${summary.total} APIs completed successfully in ${duration}ms`,
      orchestrationId,
      summary,
    })
  } else if (summary.failed > 0) {
    // Partial success notification
    notifications.push({
      type: 'orchestration-partial',
      subject: `API Orchestration Completed with Errors`,
      message: `${summary.successful} of ${summary.total} APIs succeeded. ${summary.failed} failed.`,
      orchestrationId,
      summary,
      severity: summary.failed > summary.successful ? 'high' : 'medium',
    })
  } else {
    // Failure notification
    notifications.push({
      type: 'orchestration-failure',
      subject: `API Orchestration Failed`,
      message: `All ${summary.total} APIs failed`,
      orchestrationId,
      summary,
      severity: 'critical',
    })
  }

  // Store notifications
  state.set(`notifications-${orchestrationId}`, {
    orchestrationId,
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

  logger.info('Notifications sent', { orchestrationId, count: notifications.length })
}

