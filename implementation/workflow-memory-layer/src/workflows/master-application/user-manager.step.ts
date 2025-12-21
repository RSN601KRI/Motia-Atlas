/**
 * User Manager Step
 * Manages user operations (create, update, authenticate, authorize)
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'UserManager',
  type: 'event',
  subscribes: ['subsystem.user.trigger'],
  emits: [
    'user.authenticated',
    'user.authorized',
    'user.created',
    'user.updated',
    'user.profile-loaded',
    'user.preferences-loaded',
    'user.completed',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['UserManager'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, operation, data, userId } = input || {}
  
  logger.info('Managing user operation', { executionId, operation, userId })

  try {
    switch (operation) {
      case 'authenticate': {
        const { username, password } = data || {}
        
        // Simulate authentication
        const authenticated = await authenticateUser(username, password)
        
        if (authenticated) {
          const sessionToken = `SESSION-${Date.now()}-${Math.random().toString(36).substring(7)}`
          
          state.set(`session-${sessionToken}`, {
            userId: authenticated.userId,
            username,
            authenticatedAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
          })

          await emit({
            topic: 'user.authenticated',
            data: {
              executionId,
              userId: authenticated.userId,
              sessionToken,
              authenticated,
            },
          })
        }
        break
      }

      case 'authorize': {
        const { resource, action } = data || {}
        
        // Check authorization
        const authorized = await checkAuthorization(userId, resource, action)
        
        await emit({
          topic: 'user.authorized',
          data: {
            executionId,
            userId,
            resource,
            action,
            authorized,
          },
        })
        break
      }

      case 'create': {
        const { email, name, role = 'user' } = data || {}
        const newUserId = `user-${Date.now()}-${Math.random().toString(36).substring(7)}`
        
        const user = {
          userId: newUserId,
          email,
          name,
          role,
          createdAt: new Date().toISOString(),
        }

        state.set(`user-${newUserId}`, user)

        await emit({
          topic: 'user.created',
          data: {
            executionId,
            user,
          },
        })
        break
      }

      case 'update': {
        const updates = data || {}
        const user = state.get(`user-${userId}`) || {}
        
        const updatedUser = {
          ...user,
          ...updates,
          updatedAt: new Date().toISOString(),
        }

        state.set(`user-${userId}`, updatedUser)

        await emit({
          topic: 'user.updated',
          data: {
            executionId,
            userId,
            user: updatedUser,
          },
        })
        break
      }

      case 'profile': {
        // Load user profile with memory insights
        const user = state.get(`user-${userId}`) || {}
        
        let preferences: any[] = []
        try {
          preferences = await mem0EnhancedService.searchMemories(
            `user ${userId} preferences`,
            { userId, limit: 5 }
          )
        } catch (error) {
          logger.warn('Failed to load preferences from memory', { error })
        }

        await emit({
          topic: 'user.profile-loaded',
          data: {
            executionId,
            userId,
            user,
            preferences: preferences.map((p: any) => p.memory || p.data?.memory),
          },
        })
        break
      }
    }

    await emit({
      topic: 'user.completed',
      data: {
        executionId,
        operation,
        userId,
      },
    })

    logger.info('User operation completed', { executionId, operation, userId })
  } catch (error) {
    logger.error('User operation failed', { error, executionId, operation })
    
    await emit({
      topic: 'error.occurred',
      data: {
        error,
        context: {
          executionId,
          workflowId,
          subsystem: 'user',
          operation,
        },
      },
    })
  }
}

async function authenticateUser(username: string, password: string): Promise<{ userId: string; role: string } | null> {
  await new Promise(resolve => setTimeout(resolve, 100))
  // Simulate authentication (90% success rate)
  if (Math.random() > 0.1) {
    return {
      userId: `user-${username}`,
      role: username.includes('admin') ? 'admin' : 'user',
    }
  }
  return null
}

async function checkAuthorization(userId: string, resource: string, action: string): Promise<boolean> {
  await new Promise(resolve => setTimeout(resolve, 50))
  // Simulate authorization check
  const userRoles: Record<string, string[]> = {
    'user-123': ['user'],
    'admin-456': ['admin', 'user'],
  }
  const roles = userRoles[userId] || ['guest']
  
  // Simple authorization logic
  if (roles.includes('admin')) return true
  if (resource === 'order' && action === 'create' && roles.includes('user')) return true
  if (resource === 'profile' && action === 'read' && roles.includes('user')) return true
  
  return false
}

