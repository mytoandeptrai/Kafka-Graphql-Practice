import { Resolver, Mutation, Args, ID } from '@nestjs/graphql';
import { Logger, UseGuards } from '@nestjs/common';
import { ProductsService } from '../products/products.service';
import { OrdersService } from '../orders/orders.service';
import { EmailService } from '../email/email.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../auth/decorators/roles.decorator';

@Resolver()
export class TestResolver {
  private readonly logger = new Logger(TestResolver.name);

  constructor(
    private readonly productsService: ProductsService,
    private readonly ordersService: OrdersService,
    private readonly emailService: EmailService,
  ) {}

  @Mutation(() => String, { description: 'Test Kafka flow with sample data' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async testKafkaFlow(): Promise<string> {
    try {
      this.logger.log('🚀 Starting Kafka flow test...');

      // 1. Test Product Stock Update
      this.logger.log('📦 Testing product stock update...');
      
      // Find first product to test with
      const products = await this.productsService.findAll();
      if (products.length === 0) {
        return 'No products found to test with. Please seed some data first.';
      }

      const testProduct = products[0];
      this.logger.log(`Using test product: ${testProduct.name} (ID: ${testProduct.id})`);

      // Decrease stock to trigger low stock alert
      await this.productsService.updateStock(testProduct.id, 5, 'decrease');
      
      // Wait a bit for Kafka processing
      await this.delay(1000);

      // 2. Test Order Flow
      this.logger.log('🛒 Testing order flow...');
      
      // Create a test order
      const testOrderData = {
        customerName: 'John Doe',
        customerEmail: 'john.doe@example.com',
        customerPhone: '+1234567890',
        shippingAddress: {
          street: '123 Test Street',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345',
          country: 'Test Country'
        },
        billingAddress: {
          street: '123 Test Street',
          city: 'Test City',
          state: 'Test State',
          zipCode: '12345',
          country: 'Test Country'
        },
        orderItems: [
          {
            productId: testProduct.id,
            quantity: 2,
            unitPrice: testProduct.price,
            totalPrice: testProduct.price * 2,
          }
        ],
        totalAmount: testProduct.price * 2,
        finalAmount: testProduct.price * 2,
      };

      // Create order with Kafka events
      const order = await this.ordersService.createOrderWithEvents(testOrderData);
      this.logger.log(`Created test order: ${order.id}`);

      // Wait for email processing
      await this.delay(1000);

      // Pay the order
      await this.ordersService.payOrder(order.id, 'credit_card');
      this.logger.log(`Paid order: ${order.id}`);

      // Wait for email processing
      await this.delay(1000);

      // Ship the order
      await this.ordersService.shipOrder(order.id, 'TRACK123456789');
      this.logger.log(`Shipped order: ${order.id}`);

      // Wait for final email processing
      await this.delay(1000);

      this.logger.log('✅ Kafka flow test completed successfully!');

      return `Kafka flow test completed successfully! 
      
      Events triggered:
      1. ✅ Product stock decreased (${testProduct.name})
      2. ✅ Order created (${order.id})
      3. ✅ Order paid (${order.id})
      4. ✅ Order shipped (${order.id})
      
      Check the console logs to see the email notifications that were sent!`;

    } catch (error) {
      this.logger.error('❌ Kafka flow test failed:', error);
      return `Kafka flow test failed: ${error.message}`;
    }
  }

  @Mutation(() => String, { description: 'Test product stock update' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async testProductStockUpdate(
    @Args('productId', { type: () => ID }) productId: string,
    @Args('quantity') quantity: number,
    @Args('operation') operation: 'increase' | 'decrease',
  ): Promise<string> {
    try {
      const product = await this.productsService.updateStock(productId, quantity, operation);
      
      return `Stock updated successfully! 
      Product: ${product.name}
      New Stock: ${product.stock}
      Operation: ${operation} ${quantity}
      
      Check console for Kafka events and email notifications!`;
    } catch (error) {
      this.logger.error('❌ Product stock update test failed:', error);
      return `Product stock update failed: ${error.message}`;
    }
  }

  @Mutation(() => String, { description: 'Test order payment' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async testOrderPayment(
    @Args('orderId', { type: () => ID }) orderId: string,
    @Args('paymentMethod') paymentMethod: string,
  ): Promise<string> {
    try {
      const order = await this.ordersService.payOrder(orderId, paymentMethod);
      
      return `Order paid successfully!
      Order ID: ${order.id}
      Payment Method: ${paymentMethod}
      Status: ${order.status}
      
      Check console for Kafka events and email notifications!`;
    } catch (error) {
      this.logger.error('❌ Order payment test failed:', error);
      return `Order payment failed: ${error.message}`;
    }
  }

  @Mutation(() => String, { description: 'Send test email' })
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('admin')
  async testEmail(
    @Args('to') to: string,
    @Args('subject') subject: string,
    @Args('content') content: string,
  ): Promise<string> {
    try {
      await this.emailService.sendTestEmail(to, subject, content);
      
      return `Test email sent successfully!
      To: ${to}
      Subject: ${subject}
      
      Check console for email output!`;
    } catch (error) {
      this.logger.error('❌ Test email failed:', error);
      return `Test email failed: ${error.message}`;
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
