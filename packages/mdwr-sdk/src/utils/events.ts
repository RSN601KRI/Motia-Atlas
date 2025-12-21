/**
 * Event System Utilities
 * 
 * Provides utilities for event-driven workflow communication
 */

import type { WorkflowEvent } from "../types";

export interface EventEmitter {
  emit(event: WorkflowEvent): Promise<void>;
  on(topic: string, handler: (data: any) => Promise<void> | void): void;
  off(topic: string, handler?: (data: any) => Promise<void> | void): void;
  once(topic: string, handler: (data: any) => Promise<void> | void): void;
}

/**
 * Create an event emitter
 */
export function createEventEmitter(): EventEmitter {
  const handlers: Map<string, Set<(data: any) => Promise<void> | void>> = new Map();
  const onceHandlers: Map<string, Set<(data: any) => Promise<void> | void>> = new Map();

  return {
    async emit(event: WorkflowEvent): Promise<void> {
      const topic = event.topic;
      const data = event.data;

      // Execute regular handlers
      const regularHandlers = handlers.get(topic);
      if (regularHandlers) {
        for (const handler of regularHandlers) {
          try {
            await handler(data);
          } catch (error) {
            console.error(`Error in event handler for topic "${topic}":`, error);
          }
        }
      }

      // Execute once handlers and remove them
      const onceHandlersForTopic = onceHandlers.get(topic);
      if (onceHandlersForTopic) {
        for (const handler of onceHandlersForTopic) {
          try {
            await handler(data);
          } catch (error) {
            console.error(`Error in once event handler for topic "${topic}":`, error);
          }
        }
        onceHandlers.delete(topic);
      }
    },

    on(topic: string, handler: (data: any) => Promise<void> | void): void {
      if (!handlers.has(topic)) {
        handlers.set(topic, new Set());
      }
      handlers.get(topic)!.add(handler);
    },

    off(topic: string, handler?: (data: any) => Promise<void> | void): void {
      if (!handler) {
        handlers.delete(topic);
        return;
      }

      const topicHandlers = handlers.get(topic);
      if (topicHandlers) {
        topicHandlers.delete(handler);
        if (topicHandlers.size === 0) {
          handlers.delete(topic);
        }
      }
    },

    once(topic: string, handler: (data: any) => Promise<void> | void): void {
      if (!onceHandlers.has(topic)) {
        onceHandlers.set(topic, new Set());
      }
      onceHandlers.get(topic)!.add(handler);
    },
  };
}

/**
 * Event bus for cross-workflow communication
 */
export class EventBus {
  private static instance: EventBus;
  private emitter: EventEmitter;

  private constructor() {
    this.emitter = createEventEmitter();
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  async emit(event: WorkflowEvent): Promise<void> {
    await this.emitter.emit(event);
  }

  on(topic: string, handler: (data: any) => Promise<void> | void): void {
    this.emitter.on(topic, handler);
  }

  off(topic: string, handler?: (data: any) => Promise<void> | void): void {
    this.emitter.off(topic, handler);
  }

  once(topic: string, handler: (data: any) => Promise<void> | void): void {
    this.emitter.once(topic, handler);
  }
}

