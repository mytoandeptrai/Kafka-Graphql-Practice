import { Injectable, NotFoundException, Logger, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';
import { KafkaProducer } from '../kafka/utils/kafka.producer';

@Injectable()
export class ProductsService implements OnModuleInit {
  private readonly logger = new Logger(ProductsService.name);

  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly kafkaProducer: KafkaProducer,
  ) {}

  async onModuleInit() {
    // Connect Kafka Producer when ProductsService initializes
    try {
      await this.kafkaProducer.connect();
      this.logger.log('✅ Kafka Producer connected successfully in ProductsService');
    } catch (error) {
      this.logger.warn('⚠️ Kafka Producer connection failed in ProductsService, continuing without Kafka...', error.message);
    }
  }

  async create(createProductDto: CreateProductDto): Promise<Product> {
    const product = this.productRepository.create(createProductDto);
    return this.productRepository.save(product);
  }

  async findAll(): Promise<Product[]> {
    return this.productRepository.find({
      relations: ['category', 'variants'],
    });
  }

  async findOne(id: string): Promise<Product> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: ['category', 'variants'],
    });

    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }

    return product;
  }

  async findFeatured(): Promise<Product[]> {
    return this.productRepository.find({
      where: { isFeatured: true, isActive: true },
      relations: ['category', 'variants'],
    });
  }

  async findByCategory(categoryId: string): Promise<Product[]> {
    return this.productRepository.find({
      where: { categoryId, isActive: true },
      relations: ['category', 'variants'],
    });
  }

  async update(id: string, updateProductDto: UpdateProductDto): Promise<Product> {
    const product = await this.findOne(id);
    Object.assign(product, updateProductDto);
    return this.productRepository.save(product);
  }

  async remove(id: string): Promise<void> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
  }

  async updateStock(productId: string, quantity: number, operation: 'increase' | 'decrease'): Promise<Product> {
    const product = await this.findOne(productId);
    const oldStock = product.stock;
    
    if (operation === 'increase') {
      product.stock += quantity;
    } else {
      product.stock = Math.max(0, product.stock - quantity);
    }

    const updatedProduct = await this.productRepository.save(product);
    
    await this.sendStockUpdateEvent(updatedProduct, oldStock, quantity, operation);
    
    this.logger.log(`📦 Stock updated for product ${productId}: ${oldStock} → ${updatedProduct.stock}`);
    
    return updatedProduct;
  }

  private async sendStockUpdateEvent(
    product: Product, 
    oldStock: number, 
    quantity: number, 
    operation: 'increase' | 'decrease'
  ): Promise<void> {
    try {
      const event = {
        eventType: 'STOCK_UPDATED',
        productId: product.id,
        productName: product.name,
        oldStock,
        newStock: product.stock,
        quantity,
        operation,
        timestamp: new Date().toISOString(),
        isLowStock: product.stock <= 10, // Alert if stock <= 10
        isOutOfStock: product.stock === 0,
      };

      await this.kafkaProducer.send({
        topic: 'product-events',
        messages: [{
          value: JSON.stringify(event)
        }]
      });

      this.logger.log(`📡 Kafka event sent: STOCK_UPDATED for product ${product.id}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send Kafka event for product ${product.id}:`, error);
    }
  }
}
