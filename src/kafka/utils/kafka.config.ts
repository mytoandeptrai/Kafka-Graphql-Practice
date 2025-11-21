import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Kafka, KafkaConfig as KafkaJSConfig } from 'kafkajs';
import { KafkaClientConfig } from '../types/kafka.type';

@Injectable()
export class KafkaConfigService {
  private readonly kafkaConfig: KafkaJSConfig;

  constructor(private readonly configService: ConfigService) {
    this.kafkaConfig = this.createKafkaConfig();
  }

  private createKafkaConfig(): KafkaJSConfig {
    const clientId = this.configService.get<string>('kafka.clientId');
    const brokers = this.configService.get<string[]>('kafka.brokers');

    if (!clientId) {
      throw new Error('Kafka clientId is required. Check KAFKA_CLIENT_ID environment variable.');
    }

    if (!brokers || brokers.length === 0) {
      throw new Error('Kafka brokers are required. Check KAFKA_BROKERS environment variable.');
    }

    return {
      clientId,
      brokers,
      connectionTimeout: 3000,
      requestTimeout: 30000,
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    };
  }

  /**
   * Get Kafka configuration for creating Kafka instance
   */
  getKafkaConfig(): KafkaJSConfig {
    return this.kafkaConfig;
  }

  /**
   * Create a new Kafka instance with the configured settings
   */
  createKafkaInstance(): Kafka {
    return new Kafka(this.kafkaConfig);
  }

  /**
   * Get client configuration details
   */
  getClientConfig(): KafkaClientConfig {
    return {
      clientId: this.kafkaConfig.clientId!,
      brokers: this.kafkaConfig.brokers as string[],
    };
  }

  /**
   * Validate if Kafka configuration is properly set
   */
  validateConfig(): boolean {
    try {
      const config = this.getClientConfig();
      return !!(config.clientId && config.brokers && config.brokers.length > 0);
    } catch (error) {
      return false;
    }
  }
}