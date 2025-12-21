/**
 * Security Checker Step
 * Performs authentication, authorization, and security checks
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'SecurityChecker',
  type: 'event',
  subscribes: ['request.validated'],
  emits: ['security.verified', 'security.failed'],
  flows: ['master-application-flow'],
}

export const handler: Handlers['SecurityChecker'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, userId, operation, subsystem } = input || {}
  
  logger.info('Performing security checks', { executionId, userId, operation, subsystem })

  const securityChecks = {
    authenticated: false,
    authorized: false,
    rateLimited: false,
    suspicious: false,
    checks: [] as string[],
  }

  // Authentication check
  if (userId && userId !== 'anonymous') {
    securityChecks.authenticated = true
    securityChecks.checks.push('authentication-passed')
  } else {
    securityChecks.checks.push('authentication-failed')
  }

  // Authorization check (simplified)
  const userRoles: Record<string, string[]> = {
    'user-123': ['user', 'buyer'],
    'admin-456': ['admin', 'approver'],
    'manager-789': ['manager', 'approver'],
  }

  const roles = userRoles[userId || ''] || ['guest']
  const requiredRoles: Record<string, string[]> = {
    'approval': ['approver', 'admin', 'manager'],
    'analytics': ['analyst', 'admin'],
    'order': ['user', 'buyer', 'admin'],
  }

  const required = requiredRoles[subsystem] || []
  if (required.length === 0 || required.some(r => roles.includes(r))) {
    securityChecks.authorized = true
    securityChecks.checks.push('authorization-passed')
  } else {
    securityChecks.checks.push('authorization-failed')
  }

  // Rate limiting check (simplified)
  const rateLimitKey = `rate-limit-${userId}`
  const rateLimitData = state.get(rateLimitKey) || { count: 0, resetAt: Date.now() + 60000 }
  
  if (Date.now() > rateLimitData.resetAt) {
    rateLimitData.count = 0
    rateLimitData.resetAt = Date.now() + 60000
  }

  if (rateLimitData.count < 100) { // 100 requests per minute
    rateLimitData.count++
    state.set(rateLimitKey, rateLimitData)
    securityChecks.checks.push('rate-limit-passed')
  } else {
    securityChecks.rateLimited = true
    securityChecks.checks.push('rate-limit-exceeded')
  }

  // Suspicious activity check using memory
  try {
    const recentActivity = await mem0EnhancedService.searchMemories(
      `user ${userId} activity ${operation} ${subsystem}`,
      { userId: userId || 'system', limit: 10 }
    )

    // Check for unusual patterns
    const recentCount = recentActivity.filter((m: any) => {
      const timestamp = m.created_at ? new Date(m.created_at).getTime() : 0
      return Date.now() - timestamp < 60000 // Last minute
    }).length

    if (recentCount > 50) {
      securityChecks.suspicious = true
      securityChecks.checks.push('suspicious-activity-detected')
    } else {
      securityChecks.checks.push('activity-normal')
    }
  } catch (error) {
    logger.warn('Memory check failed', { error })
    securityChecks.checks.push('memory-check-skipped')
  }

  // Store security check results
  state.set(`security-${executionId}`, {
    executionId,
    ...securityChecks,
    checkedAt: new Date().toISOString(),
  })

  // Determine if security passed
  const securityPassed = 
    securityChecks.authenticated &&
    securityChecks.authorized &&
    !securityChecks.rateLimited &&
    !securityChecks.suspicious

  if (securityPassed) {
    await emit({
      topic: 'security.verified',
      data: {
        executionId,
        workflowId,
        userId,
        securityChecks,
        ...input,
      },
    })

    logger.info('Security checks passed', { executionId, checks: securityChecks.checks })
  } else {
    await emit({
      topic: 'security.failed',
      data: {
        executionId,
        workflowId,
        userId,
        securityChecks,
        reason: securityChecks.checks.filter(c => c.includes('failed') || c.includes('exceeded') || c.includes('detected')),
      },
    })

    logger.warn('Security checks failed', {
      executionId,
      failedChecks: securityChecks.checks.filter(c => c.includes('failed')),
    })
  }
}

