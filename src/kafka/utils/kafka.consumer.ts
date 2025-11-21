import { Injectable, Logger } from "@nestjs/common";
import { Consumer, Kafka } from "kafkajs";
import process from "process";
import { setTimeout as sleep } from "timers/promises";
import { IKafkaConsumer, KafkaConsumerOptions } from "../types/kafka.type";
import { KafkaConfigService } from "./kafka.config";

@Injectable()
export class KafkaConsumer implements IKafkaConsumer {
  private readonly kafka: Kafka;
  private readonly consumers: Map<string, Consumer> = new Map();
  private readonly logger = new Logger(KafkaConsumer.name);

  constructor(private readonly kafkaConfigService: KafkaConfigService) {
    const config = this.kafkaConfigService.getKafkaConfig();
    this.kafka = new Kafka({
      clientId: config.clientId,
      brokers: config.brokers,
    });
  }

  /**
   * Create and connect a consumer for specific topic and groupId
   */
  async createConsumer({
    retries = 3,
    ...options
  }: KafkaConsumerOptions): Promise<string> {
    const consumerKey = `${options.topic}-${options.groupId}`;

    if (this.consumers.has(consumerKey)) {
      this.logger.warn(
        `[KafkaConsumer] Consumer already exists for ${consumerKey}`
      );
      return consumerKey;
    }

    const consumer = this.kafka.consumer({ groupId: options.groupId });

    // Connect with retry logic
    let attempt = 0;
    while (attempt < retries) {
      try {
        await consumer.connect();
        this.logger.log(`[KafkaConsumer] Connected: ${consumerKey}`);
        break;
      } catch (error) {
        attempt++;
        this.logger.error(
          `[KafkaConsumer] Failed to connect ${consumerKey}`,
          error instanceof Error ? error : String(error),
          { attempt }
        );
        if (attempt >= retries) {
          throw error;
        }
        await sleep(1000 * attempt);
      }
    }

    // Subscribe to topic
    await consumer.subscribe({
      topic: options.topic,
      fromBeginning: options.fromBeginning ?? false,
    });

    this.consumers.set(consumerKey, consumer);
    this.logger.log(
      `[KafkaConsumer] Subscribed to ${options.topic} with group ${options.groupId}`
    );

    return consumerKey;
  }

  /**
   * Disconnect a specific consumer
   */
  async disconnectConsumer(consumerKey: string): Promise<void> {
    const consumer = this.consumers.get(consumerKey);
    if (!consumer) {
      this.logger.warn(`[KafkaConsumer] Consumer ${consumerKey} not found`);
      return;
    }

    try {
      await consumer.disconnect();
      this.consumers.delete(consumerKey);
      this.logger.log(`[KafkaConsumer] Disconnected: ${consumerKey}`);
    } catch (error) {
      this.logger.error(
        `[KafkaConsumer] Failed to disconnect ${consumerKey}`,
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }

  /**
   * Disconnect all consumers
   */
  async disconnect(): Promise<void> {
    const disconnectPromises = Array.from(this.consumers.keys()).map((key) =>
      this.disconnectConsumer(key)
    );

    await Promise.all(disconnectPromises);
    this.logger.log("[KafkaConsumer] All consumers disconnected");
  }

  /**
   * Subscribe a consumer to a topic
   */
  async subscribe(options: KafkaConsumerOptions) {
    const consumerKey = await this.createConsumer(options);
    const consumer = this.consumers.get(consumerKey)!;

    try {
      await consumer.subscribe({
        topic: options.topic,
        fromBeginning: options.fromBeginning ?? false,
      });

      this.logger.log(
        `[KafkaConsumer] Subscribed to topic: ${options.topic} with group: ${options.groupId}`
      );
      return consumerKey;
    } catch (error) {
      this.logger.error(
        `[KafkaConsumer] Failed to subscribe ${consumerKey}`,
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }

  /**
   * Start consuming messages for a specific consumer
   */
  async run(
    consumerKey: string,
    handler: (message: {
      key: string | null;
      value: string | null;
      topic: string;
      partition: number;
    }) => Promise<void>
  ): Promise<void> {
    const consumer = this.consumers.get(consumerKey);
    if (!consumer) {
      throw new Error(
        `Consumer ${consumerKey} not found. Call subscribe() first.`
      );
    }

    try {
      await consumer.run({
        eachMessage: async ({ topic, partition, message }) => {
          try {
            const key = message.key?.toString() || null;
            const value = message.value?.toString() || null;

            await handler({ key, value, topic, partition });

            this.logger.debug(
              `[KafkaConsumer] Message processed: ${topic}/${partition}`,
              {
                key: key?.substring(0, 50),
                consumerKey,
              }
            );
          } catch (handlerError) {
            this.logger.error(
              `[KafkaConsumer] Handler error for ${consumerKey}`,
              handlerError instanceof Error
                ? handlerError
                : String(handlerError)
            );
          }
        },
      });
    } catch (error) {
      this.logger.error(
        `[KafkaConsumer] Failed to run consumer ${consumerKey}`,
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }

  /**
   * Get list of active consumer keys
   */
  getActiveConsumers(): string[] {
    return Array.from(this.consumers.keys());
  }
  /**
   * Setup graceful shutdown for all consumers
   */
  public setupGracefulShutdown(): void {
    process.on("SIGTERM", async () => {
      this.logger.log(
        "[KafkaConsumer] SIGTERM received, disconnecting all consumers..."
      );
      await this.disconnect();
      process.exit(0);
    });
  }
}
