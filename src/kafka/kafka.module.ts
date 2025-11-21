import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { KafkaConfigService } from "./utils/kafka.config";
import { KafkaAdmin } from "./utils/kafka.admin";
import { KafkaProducer } from "./utils/kafka.producer";
import { KafkaConsumer } from "./utils/kafka.consumer";
import { KafkaService } from "./kafka.service";
import { KafkaPracticeService } from "./kafka-practice.service";

@Module({
  imports: [ConfigModule],
  providers: [
    KafkaService,
    KafkaConfigService,
    KafkaAdmin,
    KafkaProducer,
    KafkaConsumer,
  ],
  exports: [
    KafkaService,
    KafkaConfigService,
    KafkaAdmin,
    KafkaProducer,
    KafkaConsumer,
  ],
})
export class KafkaModule {}
