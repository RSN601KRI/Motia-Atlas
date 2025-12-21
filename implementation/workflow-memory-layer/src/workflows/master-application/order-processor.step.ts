/**
 * Order Processor Step
 * Complete order processing workflow
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'OrderProcessor',
  type: 'event',
  subscribes: ['subsystem.order.trigger'],
  emits: [
    'order.validated',
    'order.inventory-checked',
    'order.payment-processed',
    'order.fulfilled',
    'order.completed',
    'order.failed',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['OrderProcessor'] = async (input, { emit, logger, state }) => {
  const { executionId, workflowId, operation, data, userId } = input || {}
  
  logger.info('Processing order', { executionId, operation, userId })

  try {
    if (operation === 'create' || operation === 'process') {
      const orderId = `ORD-${Date.now()}-${Math.random().toString(36).substring(7)}`
      const order = {
        orderId,
        customerId: data?.customerId || userId,
        items: data?.items || [],
        total: 0,
        status: 'pending',
        createdAt: new Date().toISOString(),
      }

      // Calculate total
      order.total = order.items.reduce((sum: number, item: any) => 
        sum + (item.price || 0) * (item.quantity || 1), 0
      )

      // Store order
      state.set(`order-${orderId}`, order)

      // Step 1: Validate order
      await emit({
        topic: 'order.validated',
        data: {
          executionId,
          orderId,
          order,
        },
      })

      // Step 2: Check inventory
      const inventoryAvailable = await checkInventory(order.items)
      await emit({
        topic: 'order.inventory-checked',
        data: {
          executionId,
          orderId,
          inventoryAvailable,
          order,
        },
      })

      if (!inventoryAvailable) {
        order.status = 'failed'
        order.failureReason = 'Insufficient inventory'
        state.set(`order-${orderId}`, order)
        
        await emit({
          topic: 'order.failed',
          data: {
            executionId,
            orderId,
            reason: 'Insufficient inventory',
            order,
          },
        })
        return
      }

      // Step 3: Process payment
      await emit({
        topic: 'payment.process',
        data: {
          executionId,
          orderId,
          amount: order.total,
          customerId: order.customerId,
          paymentMethod: data?.paymentMethod || 'credit-card',
        },
      })

      // Step 4: Fulfill order
      order.status = 'processing'
      state.set(`order-${orderId}`, order)

      await emit({
        topic: 'order.fulfilled',
        data: {
          executionId,
          orderId,
          order,
        },
      })

      // Step 5: Complete order
      order.status = 'completed'
      order.completedAt = new Date().toISOString()
      state.set(`order-${orderId}`, order)

      // Store in memory
      try {
        await mem0EnhancedService.addMemory(
          `Order ${orderId} completed successfully. Customer: ${order.customerId}, Total: ${order.total}, Items: ${order.items.length}`,
          {
            userId: order.customerId,
            categories: ['order', 'transaction'],
            tags: ['completed', 'success'],
            metadata: {
              orderId,
              total: order.total,
              itemCount: order.items.length,
            },
          }
        )
      } catch (error) {
        logger.warn('Failed to store order in memory', { error })
      }

      await emit({
        topic: 'order.completed',
        data: {
          executionId,
          orderId,
          order,
        },
      })

      logger.info('Order processed successfully', { orderId, total: order.total })
    }
  } catch (error) {
    logger.error('Order processing failed', { error, executionId })
    
    await emit({
      topic: 'order.failed',
      data: {
        executionId,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    })

    // Trigger error recovery
    await emit({
      topic: 'error.occurred',
      data: {
        error,
        context: {
          executionId,
          workflowId,
          subsystem: 'order',
          operation,
        },
      },
    })
  }
}

async function checkInventory(items: any[]): Promise<boolean> {
  // Simulate inventory check
  await new Promise(resolve => setTimeout(resolve, 100))
  // 90% chance of availability
  return Math.random() > 0.1
}

