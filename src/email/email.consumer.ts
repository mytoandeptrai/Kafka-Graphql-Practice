import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { KafkaConsumer } from '../kafka/utils/kafka.consumer';
import { EmailService } from './email.service';

@Injectable()
export class EmailConsumer implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailConsumer.name);
  private consumerKeys: string[] = [];

  constructor(
    private readonly kafkaConsumer: KafkaConsumer,
    private readonly emailService: EmailService,
  ) {}

  async onModuleInit() {
    this.logger.log('🚀 EmailConsumer initializing...');
    
    // Setup Kafka consumers for different events
    try {
      await this.setupOrderEventConsumer();
      await this.setupProductEventConsumer();
      this.logger.log('✅ EmailConsumer setup completed successfully');
    } catch (error) {
      this.logger.error('❌ EmailConsumer setup failed:', error);
    }
  }

  async onModuleDestroy() {
    await this.kafkaConsumer.disconnect();
  }

  private async setupOrderEventConsumer() {
    try {
      this.logger.log('📧 Setting up order event consumer...');
      
      // Subscribe to order events
      const orderConsumerKey = await this.kafkaConsumer.subscribe({
        topic: 'order-events',
        groupId: 'email-service-order',
        fromBeginning: true, // Changed to true to receive existing messages
      });
      this.consumerKeys.push(orderConsumerKey);
      this.logger.log(`📧 Order consumer subscribed with key: ${orderConsumerKey}`);

      // Start consuming order events
      await this.kafkaConsumer.run(orderConsumerKey, async ({ key, value, topic, partition }) => {
        try {
          this.logger.log(`📧 Received order event from ${topic}/${partition}`);
          const event = JSON.parse(value || '{}');
          await this.handleOrderEvent(event);
        } catch (error) {
          this.logger.error('❌ Failed to process order event:', error);
        }
      });

      this.logger.log('✅ Order event consumer setup successfully');
    } catch (error) {
      this.logger.error('❌ Failed to setup order event consumer:', error);
    }
  }

  private async setupProductEventConsumer() {
    try {
      this.logger.log('📦 Setting up product event consumer...');
      
      // Subscribe to product events
      const productConsumerKey = await this.kafkaConsumer.subscribe({
        topic: 'product-events',
        groupId: 'email-service-product',
        fromBeginning: true, // Changed to true to receive existing messages
      });
      this.consumerKeys.push(productConsumerKey);
      this.logger.log(`📦 Product consumer subscribed with key: ${productConsumerKey}`);

      // Start consuming product events
      await this.kafkaConsumer.run(productConsumerKey, async ({ key, value, topic, partition }) => {
        try {
          this.logger.log(`📦 Received product event from ${topic}/${partition}`);
          const event = JSON.parse(value || '{}');
          await this.handleProductEvent(event);
        } catch (error) {
          this.logger.error('❌ Failed to process product event:', error);
        }
      });

      this.logger.log('✅ Product event consumer setup successfully');
    } catch (error) {
      this.logger.error('❌ Failed to setup product event consumer:', error);
    }
  }

  // Order Event Handlers
  private async handleOrderEvent(event: any) {
    this.logger.log(`📧 Processing order event: ${event.eventType}`, {
      orderId: event.orderId,
      userId: event.userId,
      customerEmail: event.customerEmail,
    });

    switch (event.eventType) {
      case 'ORDER_CREATED':
        await this.emailService.sendOrderCreatedEmail({
          orderId: event.orderId,
          customerEmail: event.customerEmail,
          customerName: event.customerName,
          totalAmount: event.totalAmount,
          itemCount: event.itemCount,
          status: event.status,
        });
        break;
      case 'ORDER_PAID':
        await this.emailService.sendOrderPaidEmail({
          orderId: event.orderId,
          customerEmail: event.customerEmail,
          customerName: event.customerName,
          totalAmount: event.totalAmount,
          paymentMethod: event.paymentMethod,
          paidAt: new Date(event.paidAt),
        });
        break;
      case 'ORDER_SHIPPED':
        await this.emailService.sendOrderShippedEmail({
          orderId: event.orderId,
          customerEmail: event.customerEmail,
          customerName: event.customerName,
          trackingNumber: event.trackingNumber,
          shippedAt: new Date(event.shippedAt),
        });
        break;
      case 'ORDER_STATUS_CHANGED':
        await this.emailService.sendOrderStatusChangedEmail({
          orderId: event.orderId,
          customerEmail: event.customerEmail,
          customerName: event.customerName,
          oldStatus: event.oldStatus,
          newStatus: event.newStatus,
          timestamp: event.timestamp,
        });
        break;
      default:
        this.logger.warn(`Unknown order event type: ${event.eventType}`);
    }
  }

  // Product Event Handlers
  private async handleProductEvent(event: any) {
    this.logger.log(`📧 Processing product event: ${event.eventType}`, {
      productId: event.productId,
      productName: event.productName,
      oldStock: event.oldStock,
      newStock: event.newStock,
      isLowStock: event.isLowStock,
      isOutOfStock: event.isOutOfStock,
    });

    switch (event.eventType) {
      case 'STOCK_UPDATED':
        this.logger.log(`📦 Stock update details:`, {
          productName: event.productName,
          oldStock: event.oldStock,
          newStock: event.newStock,
          isLowStock: event.isLowStock,
          isOutOfStock: event.isOutOfStock,
          willSendEmail: event.isLowStock || event.isOutOfStock,
        });
        
        await this.emailService.sendStockAlertEmail({
          productId: event.productId,
          productName: event.productName,
          oldStock: event.oldStock,
          newStock: event.newStock,
          operation: event.operation,
          quantity: event.quantity,
          timestamp: event.timestamp,
          isLowStock: event.isLowStock,
          isOutOfStock: event.isOutOfStock,
        });
        break;
      default:
        this.logger.warn(`Unknown product event type: ${event.eventType}`);
    }
  }
}
