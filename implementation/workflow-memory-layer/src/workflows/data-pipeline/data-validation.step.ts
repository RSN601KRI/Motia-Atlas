/**
 * Data Validation and Cleansing Step
 * Cleanses and validates data to ensure quality and consistency
 */

import type { EventConfig, Handlers } from 'motia'
import { z } from 'zod'

// Validation schema
const DataRecordSchema = z.object({
  id: z.number().optional(),
  processed: z.boolean().optional(),
  calculatedValue: z.number(),
  source: z.string().optional(),
})

export const config: EventConfig = {
  name: 'DataValidation',
  type: 'event',
  subscribes: ['data.fetched', 'data.processed'],
  emits: ['data.validated', 'data.validation-failed'],
  flows: ['data-pipeline-flow'],
}

export const handler: Handlers['DataValidation'] = async (input, { emit, logger, state }) => {
  const { data, processed, source } = input || {}
  
  logger.info('Validating and cleansing data', { source, recordCount: (data || processed || []).length })

  const recordsToValidate = processed || data || []
  const validated: any[] = []
  const errors: any[] = []

  // Validate and cleanse each record
  for (const record of recordsToValidate) {
    try {
      // Validate structure
      const validatedRecord = DataRecordSchema.parse(record)
      
      // Additional business rules
      if (validatedRecord.calculatedValue < 0) {
        throw new Error('Negative calculated value not allowed')
      }
      
      if (validatedRecord.calculatedValue > 10000) {
        throw new Error('Value exceeds maximum threshold')
      }

      // Cleanse data
      const cleansed = {
        ...validatedRecord,
        validated: true,
        validatedAt: new Date().toISOString(),
        // Remove null/undefined values
        ...Object.fromEntries(
          Object.entries(validatedRecord).filter(([_, v]) => v != null)
        ),
      }

      validated.push(cleansed)
    } catch (error) {
      errors.push({
        record,
        error: error instanceof Error ? error.message : 'Validation failed',
        timestamp: new Date().toISOString(),
      })
    }
  }

  // Store validation results
  state.set('data-validation', {
    validatedCount: validated.length,
    errorCount: errors.length,
    validationRate: recordsToValidate.length > 0 
      ? (validated.length / recordsToValidate.length) * 100 
      : 0,
    validatedAt: new Date().toISOString(),
  })

  // Emit validated data
  if (validated.length > 0) {
    await emit({
      topic: 'data.validated',
      data: {
        validated,
        source,
        metadata: {
          validationRate: (validated.length / recordsToValidate.length) * 100,
          timestamp: new Date().toISOString(),
        },
      },
    })
  }

  // Emit errors if any
  if (errors.length > 0) {
    await emit({
      topic: 'data.validation-failed',
      data: {
        errors,
        source,
        errorCount: errors.length,
      },
    })
  }

  logger.info('Data validation completed', {
    validated: validated.length,
    errors: errors.length,
    validationRate: recordsToValidate.length > 0 
      ? ((validated.length / recordsToValidate.length) * 100).toFixed(2) + '%'
      : '0%',
  })
}

