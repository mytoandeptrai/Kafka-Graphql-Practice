import { Module } from '@nestjs/common';
import { TestResolver } from './test.resolver';
import { ProductsModule } from '../products/products.module';
import { OrdersModule } from '../orders/orders.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [ProductsModule, OrdersModule, EmailModule],
  providers: [TestResolver],
})
export class TestModule {}
