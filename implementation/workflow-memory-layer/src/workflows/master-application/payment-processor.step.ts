/**
 * Payment Processor Step
 * Handles payment processing with multiple payment methods
 */

import type { EventConfig, Handlers } from 'motia'
import { mem0EnhancedService } from '../../services/memory/mem0-enhanced.service'

export const config: EventConfig = {
  name: 'PaymentProcessor',
  type: 'event',
  subscribes: ['payment.process', 'subsystem.payment.trigger'],
  emits: [
    'payment.validated',
    'payment.processed',
    'payment.failed',
    'payment.refunded',
    'payment.completed',
  ],
  flows: ['master-application-flow'],
}

export const handler: Handlers['PaymentProcessor'] = async (input, { emit, logger, state }) => {
  const { executionId, orderId, amount, customerId, paymentMethod } = input || {}
  
  logger.info('Processing payment', { executionId, orderId, amount, paymentMethod })

  const paymentId = `PAY-${Date.now()}-${Math.random().toString(36).substring(7)}`
  
  const payment = {
    paymentId,
    orderId,
    customerId,
    amount,
    paymentMethod,
    status: 'pending',
    createdAt: new Date().toISOString(),
  }

  state.set(`payment-${paymentId}`, payment)

  try {
    // Step 1: Validate payment
    const validationErrors: string[] = []
    
    if (!amount || amount <= 0) {
      validationErrors.push('Invalid amount')
    }
    if (!paymentMethod) {
      validationErrors.push('Payment method required')
    }
    if (!customerId) {
      validationErrors.push('Customer ID required')
    }

    if (validationErrors.length > 0) {
      payment.status = 'failed'
      payment.failureReason = validationErrors.join(', ')
      state.set(`payment-${paymentId}`, payment)

      await emit({
        topic: 'payment.failed',
        data: {
          executionId,
          paymentId,
          orderId,
          errors: validationErrors,
          payment,
        },
      })
      return
    }

    await emit({
      topic: 'payment.validated',
      data: {
        executionId,
        paymentId,
        payment,
      },
    })

    // Step 2: Process payment based on method
    let processed = false
    let transactionId: string | null = null

    switch (paymentMethod) {
      case 'credit-card':
        transactionId = await processCreditCard(amount, customerId)
        processed = !!transactionId
        break

      case 'paypal':
        transactionId = await processPayPal(amount, customerId)
        processed = !!transactionId
        break

      case 'bank-transfer':
        transactionId = await processBankTransfer(amount, customerId)
        processed = !!transactionId
        break

      default:
        throw new Error(`Unsupported payment method: ${paymentMethod}`)
    }

    if (processed && transactionId) {
      payment.status = 'completed'
      payment.transactionId = transactionId
      payment.completedAt = new Date().toISOString()
      state.set(`payment-${paymentId}`, payment)

      // Store in memory
      try {
        await mem0EnhancedService.addMemory(
          `Payment ${paymentId} processed successfully. Amount: ${amount}, Method: ${paymentMethod}, Transaction: ${transactionId}`,
          {
            userId: customerId,
            categories: ['payment', 'transaction'],
            tags: ['completed', paymentMethod],
            metadata: {
              paymentId,
              orderId,
              amount,
              paymentMethod,
              transactionId,
            },
          }
        )
      } catch (error) {
        logger.warn('Failed to store payment in memory', { error })
      }

      await emit({
        topic: 'payment.processed',
        data: {
          executionId,
          paymentId,
          orderId,
          transactionId,
          payment,
        },
      })

      await emit({
        topic: 'payment.completed',
        data: {
          executionId,
          paymentId,
          payment,
        },
      })

      logger.info('Payment processed successfully', { paymentId, transactionId })
    } else {
      throw new Error('Payment processing failed')
    }
  } catch (error) {
    logger.error('Payment processing failed', { error, executionId, paymentId })

    payment.status = 'failed'
    payment.failureReason = error instanceof Error ? error.message : 'Unknown error'
    state.set(`payment-${paymentId}`, payment)

    await emit({
      topic: 'payment.failed',
      data: {
        executionId,
        paymentId,
        orderId,
        error: error instanceof Error ? error.message : 'Unknown error',
        payment,
      },
    })

    // Trigger error recovery
    await emit({
      topic: 'error.occurred',
      data: {
        error,
        context: {
          executionId,
          subsystem: 'payment',
          operation: 'process',
          paymentId,
          orderId,
        },
      },
    })
  }
}

async function processCreditCard(amount: number, customerId: string): Promise<string | null> {
  await new Promise(resolve => setTimeout(resolve, 200))
  // 85% success rate
  if (Math.random() > 0.15) {
    return `CC-TXN-${Date.now()}`
  }
  return null
}

async function processPayPal(amount: number, customerId: string): Promise<string | null> {
  await new Promise(resolve => setTimeout(resolve, 300))
  // 90% success rate
  if (Math.random() > 0.1) {
    return `PP-TXN-${Date.now()}`
  }
  return null
}

async function processBankTransfer(amount: number, customerId: string): Promise<string | null> {
  await new Promise(resolve => setTimeout(resolve, 500))
  // 95% success rate
  if (Math.random() > 0.05) {
    return `BT-TXN-${Date.now()}`
  }
  return null
}

