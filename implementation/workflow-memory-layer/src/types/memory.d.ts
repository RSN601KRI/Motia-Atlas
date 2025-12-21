/**
 * Type definitions for memory layer orchestration
 * 
 * Extends the Motia context to include memory information
 */
declare module 'motia' {
  interface FlowContext {
    memory?: {
      relevant: Array<{
        id?: string
        memory?: string
        data?: { memory?: string } | null
        user_id?: string
        categories?: string[]
        created_at?: Date
        score?: number
        metadata?: Record<string, any>
      }>
      userId: string
      error?: string
    }
  }
}

