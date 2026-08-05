import { EventEmitter } from "events";
import type { PelExecutionContext, PelExecutionState } from "../shared/pel";

export type PelEventType =
  | "ExecutionStarted"
  | "IntentResolved"
  | "ContextResolved"
  | "JourneySelected"
  | "RulesEvaluated"
  | "KnowledgeRetrieved"
  | "ExecutionCompleted"
  | "ExecutionFailed"
  | "JourneyCompleted"
  | "NotificationTriggered"
  | "OfflineBundleGenerated";

export interface PelEventPayload {
  eventType: PelEventType;
  executionId: string;
  timestamp: string;
  state: PelExecutionState;
  context: PelExecutionContext;
  metadata?: Record<string, unknown>;
}

class PelEventBus extends EventEmitter {
  private static instance: PelEventBus;

  private constructor() {
    super();
    this.setMaxListeners(50);
  }

  public static getInstance(): PelEventBus {
    if (!PelEventBus.instance) {
      PelEventBus.instance = new PelEventBus();
    }
    return PelEventBus.instance;
  }

  public emitPelEvent(event: PelEventPayload): boolean {
    return this.emit(event.eventType, event);
  }

  public onPelEvent(eventType: PelEventType, listener: (event: PelEventPayload) => void): this {
    return this.on(eventType, listener);
  }
}

export const pelEventBus = PelEventBus.getInstance();

// Register Default System Subscribers for Event-Driven Architecture

pelEventBus.onPelEvent("ExecutionCompleted", (event) => {
  // Event subscriber: Automatically register analytics metrics
  console.log(`[PEL EventBus] ExecutionCompleted emitted for ${event.executionId} - Status: ${event.state}`);
});

pelEventBus.onPelEvent("ExecutionFailed", (event) => {
  console.warn(`[PEL EventBus] ExecutionFailed for ${event.executionId} - Errors: ${event.context.errors.join("; ")}`);
});

pelEventBus.onPelEvent("NotificationTriggered", (event) => {
  console.log(`[PEL EventBus] NotificationTriggered for ${event.executionId}`);
});
