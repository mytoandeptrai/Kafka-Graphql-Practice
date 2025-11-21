import { Injectable, Logger } from "@nestjs/common";
import { Kafka, Producer } from "kafkajs";
import process from "process";
import { setTimeout as sleep } from "timers/promises";
import { IKafkaProducer, KafkaClientConfig } from "../types/kafka.type";
import { KafkaConfigService } from "./kafka.config";

@Injectable()
export class KafkaProducer implements IKafkaProducer {
  private readonly kafka: Kafka;
  private readonly producer: Producer;
  private readonly logger = new Logger(KafkaProducer.name);

  constructor(
    private readonly kafkaConfigService: KafkaConfigService
  ) {
    const config = this.kafkaConfigService.getKafkaConfig();
    this.kafka = new Kafka({
      clientId: config.clientId,
      brokers: config.brokers,
    });
    this.producer = this.kafka.producer();
  }

  async connect(retries = 3): Promise<void> {
    let attempt = 0;
    while (attempt < retries) {
      try {
        await this.producer.connect();
        this.logger.log("[KafkaProducer] Connected to Kafka broker(s)");
        return;
      } catch (error) {
        attempt++;
        this.logger.error(
          "[KafkaProducer] Failed to connect to Kafka",
          error instanceof Error ? error : String(error),
          {
            attempt,
          }
        );
        if (attempt >= retries) {
          throw error;
        }
        await sleep(1000 * attempt);
      }
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.producer.disconnect();
      this.logger.log("[KafkaProducer] Disconnected from Kafka broker(s)");
    } catch (error) {
      this.logger.error(
        "[KafkaProducer] Failed to disconnect from Kafka",
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }

  async send(message: import("kafkajs").ProducerRecord): Promise<void> {
    try {
      await this.producer.send(message);
      this.logger.log("[KafkaProducer] Message sent", {
        topic: message.topic,
        messages: message.messages?.length,
      });
    } catch (error) {
      this.logger.error(
        "[KafkaProducer] Failed to send message",
        error instanceof Error ? error : String(error),
        {
          topic: message.topic,
        }
      );
      throw error;
    }
  }
  // Placeholder for graceful shutdown
  public setupGracefulShutdown() {
    process.on("SIGTERM", async () => {
      this.logger.log(
        "[KafkaProducer] SIGTERM received, disconnecting producer..."
      );
      await this.disconnect();
      process.exit(0);
    });
  }
}
