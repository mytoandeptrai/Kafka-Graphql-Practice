import { Injectable, NotFoundException, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ProductsService } from '../products/products.service';
import { VariantsService } from '../variants/variants.service';
import { KafkaProducer } from '../kafka/utils/kafka.producer';

@Injectable()
export class OrdersService implements OnModuleInit {
  private readonly logger = new Logger(OrdersService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    private readonly productsService: ProductsService,
    private readonly variantsService: VariantsService,
    private readonly kafkaProducer: KafkaProducer,
  ) {}

  async onModuleInit() {
    // Connect Kafka Producer when OrdersService initializes
    try {
      await this.kafkaProducer.connect();
      this.logger.log('✅ Kafka Producer connected successfully in OrdersService');
    } catch (error) {
      this.logger.warn('⚠️ Kafka Producer connection failed in OrdersService, continuing without Kafka...', error.message);
    }
  }

  async create(createOrderDto: CreateOrderDto, userId: string): Promise<Order> {
    const order = this.orderRepository.create({
      ...createOrderDto,
      userId,
      orderNumber: `ORD-${uuidv4().substring(0, 8).toUpperCase()}`,
    });

    const savedOrder = await this.orderRepository.save(order);

    // Create order items
    for (const itemDto of createOrderDto.orderItems) {
      const product = await this.productsService.findOne(itemDto.productId);
      const variant = itemDto.variantId 
        ? await this.variantsService.findOne(itemDto.variantId)
        : null;

      const unitPrice = variant ? variant.price : product.price;
      const totalPrice = unitPrice * itemDto.quantity;

      const orderItem = this.orderItemRepository.create({
        orderId: savedOrder.id,
        productId: itemDto.productId,
        variantId: itemDto.variantId,
        quantity: itemDto.quantity,
        unitPrice,
        totalPrice,
      });

      await this.orderItemRepository.save(orderItem);
    }

    return this.findOne(savedOrder.id);
  }

  async findAll(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: ['user', 'orderItems', 'orderItems.product', 'orderItems.variant'],
    });
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['user', 'orderItems', 'orderItems.product', 'orderItems.variant'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async findByUser(userId: string): Promise<Order[]> {
    return this.orderRepository.find({
      where: { userId },
      relations: ['orderItems', 'orderItems.product', 'orderItems.variant'],
    });
  }

  async update(id: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOne(id);
    Object.assign(order, updateOrderDto);
    return this.orderRepository.save(order);
  }

  async updateStatus(id: string, status: string): Promise<Order> {
    const order = await this.findOne(id);
    const oldStatus = order.status;
    order.status = status;
    const updatedOrder = await this.orderRepository.save(order);
    
    // 📤 Send Kafka Event for status change
    await this.sendOrderStatusEvent(updatedOrder, oldStatus, status);
    
    return updatedOrder;
  }

  async remove(id: string): Promise<void> {
    const order = await this.findOne(id);
    await this.orderRepository.remove(order);
  }

  // 🚀 Kafka Integration Methods
  async createOrderWithEvents(createOrderDto: CreateOrderDto): Promise<Order> {
    // Create order normally (userId should be in the DTO)
    const order = await this.create(createOrderDto, createOrderDto.userId!);
    
    // 📤 Send Kafka Event for order creation
    await this.sendOrderCreatedEvent(order);
    
    return order;
  }

  async payOrder(orderId: string, paymentMethod: string): Promise<Order> {
    const order = await this.findOne(orderId);
    
    if (order.status !== 'pending') {
      throw new Error(`Cannot pay order with status: ${order.status}`);
    }

    // Update order status
    order.status = 'paid';
    order.paymentMethod = paymentMethod;
    order.paidAt = new Date();
    
    const paidOrder = await this.orderRepository.save(order);
    
    // 📤 Send Kafka Event for payment
    await this.sendOrderPaidEvent(paidOrder);
    
    // 📤 Reduce product stock
    await this.reduceProductStock(paidOrder);
    
    this.logger.log(`💳 Order ${orderId} has been paid with ${paymentMethod}`);
    
    return paidOrder;
  }

  async shipOrder(orderId: string, trackingNumber?: string): Promise<Order> {
    const order = await this.findOne(orderId);
    
    if (order.status !== 'paid') {
      throw new Error(`Cannot ship order with status: ${order.status}`);
    }

    order.status = 'shipped';
    order.shippedAt = new Date();
    if (trackingNumber) {
      order.trackingNumber = trackingNumber;
    }
    
    const shippedOrder = await this.orderRepository.save(order);
    
    // 📤 Send Kafka Event for shipping
    await this.sendOrderShippedEvent(shippedOrder);
    
    this.logger.log(`🚚 Order ${orderId} has been shipped`);
    
    return shippedOrder;
  }

  // Private Kafka event methods
  private async sendOrderCreatedEvent(order: Order): Promise<void> {
    try {
      const event = {
        eventType: 'ORDER_CREATED',
        orderId: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        finalAmount: order.finalAmount,
        status: order.status,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        itemCount: order.orderItems?.length || 0,
        timestamp: new Date().toISOString(),
      };

      await this.kafkaProducer.send({
        topic: 'order-events',
        messages: [{
          value: JSON.stringify(event)
        }]
      });

      this.logger.log(`📡 Kafka event sent: ORDER_CREATED for order ${order.id}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send ORDER_CREATED event for order ${order.id}:`, error);
    }
  }

  private async sendOrderPaidEvent(order: Order): Promise<void> {
    try {
      const event = {
        eventType: 'ORDER_PAID',
        orderId: order.id,
        userId: order.userId,
        totalAmount: order.totalAmount,
        paymentMethod: order.paymentMethod,
        paidAt: order.paidAt,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        timestamp: new Date().toISOString(),
      };

      await this.kafkaProducer.send({
        topic: 'order-events',
        messages: [{
          value: JSON.stringify(event)
        }]
      });

      this.logger.log(`📡 Kafka event sent: ORDER_PAID for order ${order.id}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send ORDER_PAID event for order ${order.id}:`, error);
    }
  }

  private async sendOrderShippedEvent(order: Order): Promise<void> {
    try {
      const event = {
        eventType: 'ORDER_SHIPPED',
        orderId: order.id,
        userId: order.userId,
        trackingNumber: order.trackingNumber,
        shippedAt: order.shippedAt,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        timestamp: new Date().toISOString(),
      };

      await this.kafkaProducer.send({
        topic: 'order-events',
        messages: [{
          value: JSON.stringify(event)
        }]
      });

      this.logger.log(`📡 Kafka event sent: ORDER_SHIPPED for order ${order.id}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send ORDER_SHIPPED event for order ${order.id}:`, error);
    }
  }

  private async sendOrderStatusEvent(order: Order, oldStatus: string, newStatus: string): Promise<void> {
    try {
      const event = {
        eventType: 'ORDER_STATUS_CHANGED',
        orderId: order.id,
        userId: order.userId,
        oldStatus,
        newStatus,
        customerEmail: order.customerEmail,
        customerName: order.customerName,
        timestamp: new Date().toISOString(),
      };

      await this.kafkaProducer.send({
        topic: 'order-events',
        messages: [{
          value: JSON.stringify(event)
        }]
      });

      this.logger.log(`📡 Kafka event sent: ORDER_STATUS_CHANGED for order ${order.id} (${oldStatus} → ${newStatus})`);
    } catch (error) {
      this.logger.error(`❌ Failed to send ORDER_STATUS_CHANGED event for order ${order.id}:`, error);
    }
  }

  private async reduceProductStock(order: Order): Promise<void> {
    try {
      for (const item of order.orderItems) {
        if (item.productId) {
          await this.productsService.updateStock(item.productId, item.quantity, 'decrease');
          this.logger.log(`📦 Reduced stock for product ${item.productId} by ${item.quantity}`);
        }
      }
    } catch (error) {
      this.logger.error(`❌ Failed to reduce product stock for order ${order.id}:`, error);
    }
  }
}
