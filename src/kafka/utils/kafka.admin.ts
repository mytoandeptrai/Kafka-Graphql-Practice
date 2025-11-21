import { Admin, Kafka } from "kafkajs";
import process from "process";
import { setTimeout as sleep } from "timers/promises";
import { KafkaClientConfig } from "../types/kafka.type";
import { Injectable, Logger } from "@nestjs/common";
import { KafkaConfigService } from "./kafka.config";

@Injectable()
export class KafkaAdmin {
  private readonly kafka: Kafka;
  private readonly admin: Admin;
  private readonly logger = new Logger(KafkaAdmin.name);

  constructor(
    private readonly kafkaConfigService: KafkaConfigService
  ) {
    const config = this.kafkaConfigService.getKafkaConfig();
    this.kafka = new Kafka({
      clientId: config.clientId,
      brokers: config.brokers,
    });
    this.admin = this.kafka.admin();
  }

  async connect(retries = 3): Promise<void> {
    let attempt = 0;
    while (attempt < retries) {
      try {
        await this.admin.connect();
        this.logger.log("[KafkaAdmin] Connected");
        return;
      } catch (error) {
        attempt++;
        this.logger.error(
          "[KafkaAdmin] Failed to connect",
          error instanceof Error ? error : String(error),
          { attempt }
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
      await this.admin.disconnect();
      this.logger.log("[KafkaAdmin] Disconnected");
    } catch (error) {
      this.logger.error(
        "[KafkaAdmin] Failed to disconnect",
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }

  async createTopic(
    topic: string,
    numPartitions = 3,
    replicationFactor = 1
  ): Promise<void> {
    try {
      await this.admin.createTopics({
        topics: [{ topic, numPartitions, replicationFactor }],
        waitForLeaders: true,
      });
      this.logger.log("[KafkaAdmin] Topic created", {
        topic,
        numPartitions,
        replicationFactor,
      });
    } catch (error) {
      this.logger.error(
        "[KafkaAdmin] Failed to create topic",
        error instanceof Error ? error : String(error),
        { topic }
      );
      throw error;
    }
  }

  async listTopics(): Promise<string[]> {
    try {
      const topics = await this.admin.listTopics();
      this.logger.log("Topics listed", { topics });
      return topics;
    } catch (error) {
      this.logger.error(
        "[KafkaAdmin] Failed to list topics",
        error instanceof Error ? error : String(error)
      );
      throw error;
    }
  }
  // Placeholder for graceful shutdown
  public setupGracefulShutdown() {
    process.on("SIGTERM", async () => {
      this.logger.log("SIGTERM received, disconnecting admin...");
      await this.disconnect();
      process.exit(0);
    });
  }
}
