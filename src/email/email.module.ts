import { Module } from '@nestjs/common';
import { EmailService } from './email.service';
import { EmailConsumer } from './email.consumer';
import { KafkaModule } from '../kafka/kafka.module';

@Module({
  imports: [KafkaModule],
  providers: [EmailService, EmailConsumer],
  exports: [EmailService, EmailConsumer],
})
export class EmailModule {}