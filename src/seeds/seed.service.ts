import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { faker } from '@faker-js/faker';
import { v4 as uuidv4 } from 'uuid';

import { User } from '../users/entities/user.entity';
import { Category } from '../categories/entities/category.entity';
import { Product } from '../products/entities/product.entity';
import { Variant } from '../variants/entities/variant.entity';
import { Order } from '../orders/entities/order.entity';
import { OrderItem } from '../orders/entities/order-item.entity';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Variant)
    private readonly variantRepository: Repository<Variant>,
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
  ) {}

  async seedAll() {
    this.logger.log('🌱 Starting database seeding...');

    try {
      // Clear existing data
      await this.clearDatabase();

      // Seed in order (due to foreign key constraints)
      const users = await this.seedUsers();
      const categories = await this.seedCategories();
      const products = await this.seedProducts(categories);
      const variants = await this.seedVariants(products);
      const orders = await this.seedOrders(users);
      await this.seedOrderItems(orders, products, variants);

      this.logger.log('✅ Database seeding completed successfully!');
    } catch (error) {
      this.logger.error('❌ Database seeding failed:', error);
      throw error;
    }
  }

  private async clearDatabase() {
    this.logger.log('🧹 Clearing existing data...');
    
    // Use query builder to clear all data (more reliable than delete({}))
    await this.orderItemRepository.createQueryBuilder().delete().execute();
    await this.orderRepository.createQueryBuilder().delete().execute();
    await this.variantRepository.createQueryBuilder().delete().execute();
    await this.productRepository.createQueryBuilder().delete().execute();
    await this.categoryRepository.createQueryBuilder().delete().execute();
    await this.userRepository.createQueryBuilder().delete().execute();
    
    this.logger.log('✅ Database cleared');
  }

  private async seedUsers(): Promise<User[]> {
    this.logger.log('👥 Seeding users...');

    const users: Partial<User>[] = [
      // Admin user
      {
        email: 'admin@ecommerce.com',
        firstName: 'Admin',
        lastName: 'User',
        username: 'admin',
        password: 'admin123',
        role: 'admin',
        isActive: true,
        isEmailVerified: true,
      },
      // Regular users
      ...Array.from({ length: 100 }, () => ({
        email: faker.internet.email(),
        firstName: faker.person.firstName(),
        lastName: faker.person.lastName(),
        username: faker.internet.userName(),
        password: 'password123',
        role: 'user',
        isActive: faker.datatype.boolean(0.9), // 90% active
        isEmailVerified: faker.datatype.boolean(0.8), // 80% verified
      })),
    ];

    const savedUsers = await this.userRepository.save(users);
    this.logger.log(`✅ Created ${savedUsers.length} users`);
    return savedUsers;
  }

  private async seedCategories(): Promise<Category[]> {
    this.logger.log('📂 Seeding categories...');

    const categoryData = [
      {
        name: 'Electronics',
        description: 'Electronic devices and gadgets',
        image: 'https://images.unsplash.com/photo-1498049794561-7780e7231661?w=400',
      },
      {
        name: 'Clothing',
        description: 'Fashion and apparel',
        image: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?w=400',
      },
      {
        name: 'Books',
        description: 'Books and educational materials',
        image: 'https://images.unsplash.com/photo-1481627834876-b7833e8f5570?w=400',
      },
      {
        name: 'Home & Garden',
        description: 'Home improvement and garden supplies',
        image: 'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=400',
      },
      {
        name: 'Sports',
        description: 'Sports equipment and accessories',
        image: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=400',
      },
      {
        name: 'Beauty',
        description: 'Beauty and personal care products',
        image: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=400',
      },
      {
        name: 'Automotive',
        description: 'Car parts and automotive accessories',
        image: 'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=400',
      },
      {
        name: 'Health & Wellness',
        description: 'Health supplements and wellness products',
        image: 'https://images.unsplash.com/photo-1559757148-5c350d0d3c56?w=400',
      },
      {
        name: 'Toys & Games',
        description: 'Toys, games and entertainment',
        image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400',
      },
      {
        name: 'Food & Beverages',
        description: 'Food items and beverages',
        image: 'https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?w=400',
      },
      {
        name: 'Pet Supplies',
        description: 'Pet food, toys and accessories',
        image: 'https://images.unsplash.com/photo-1601758228041-f3b2795255f1?w=400',
      },
      {
        name: 'Office Supplies',
        description: 'Office equipment and stationery',
        image: 'https://images.unsplash.com/photo-1497032628192-86f99bcd76bc?w=400',
      },
      {
        name: 'Musical Instruments',
        description: 'Musical instruments and audio equipment',
        image: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=400',
      },
      {
        name: 'Jewelry & Watches',
        description: 'Jewelry, watches and accessories',
        image: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=400',
      },
      {
        name: 'Travel & Luggage',
        description: 'Travel accessories and luggage',
        image: 'https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=400',
      },
    ];

    const savedCategories = await this.categoryRepository.save(categoryData);
    this.logger.log(`✅ Created ${savedCategories.length} categories`);
    return savedCategories;
  }

  private async seedProducts(categories: Category[]): Promise<Product[]> {
    this.logger.log('📦 Seeding products...');

    const products: Partial<Product>[] = [];
    const BATCH_SIZE = 500; // Process in batches to avoid memory issues
    const TARGET_PRODUCTS = 5000; // Target 5000 products
    const productsPerCategory = Math.ceil(TARGET_PRODUCTS / categories.length);

    this.logger.log(`🎯 Target: ${TARGET_PRODUCTS} products (${productsPerCategory} per category)`);

    // Create products for each category
    for (const category of categories) {
      this.logger.log(`📦 Creating products for category: ${category.name}`);
      
      for (let i = 0; i < productsPerCategory; i++) {
        const basePrice = faker.number.float({ min: 5, max: 2000, fractionDigits: 2 });
        const discountPrice = faker.datatype.boolean(0.3) 
          ? faker.number.float({ min: basePrice * 0.05, max: basePrice * 0.5, fractionDigits: 2 })
          : 0;

        products.push({
          name: this.generateProductName(category.name),
          description: faker.commerce.productDescription(),
          price: basePrice,
          discountPrice,
          stock: faker.number.int({ min: 0, max: 500 }),
          isActive: faker.datatype.boolean(0.95),
          isFeatured: faker.datatype.boolean(0.15),
          rating: faker.number.int({ min: 1, max: 5 }),
          reviewCount: faker.number.int({ min: 0, max: 1000 }),
          images: this.generateProductImages(),
          specifications: this.generateSpecifications(category.name),
          categoryId: category.id,
        });

        // Save in batches to avoid memory issues
        if (products.length >= BATCH_SIZE) {
          await this.productRepository.save(products);
          this.logger.log(`💾 Saved batch of ${products.length} products`);
          products.length = 0; // Clear array
        }
      }
    }

    // Save remaining products
    if (products.length > 0) {
      await this.productRepository.save(products);
      this.logger.log(`💾 Saved final batch of ${products.length} products`);
    }

    // Get total count
    const totalProducts = await this.productRepository.count();
    this.logger.log(`✅ Created ${totalProducts} products total`);
    
    // Return all products for variants seeding
    return await this.productRepository.find();
  }

  private async seedVariants(products: Product[]): Promise<Variant[]> {
    this.logger.log('🎨 Seeding variants...');

    const variants: Partial<Variant>[] = [];

    // Create 1-3 variants per product (not all products need variants)
    for (const product of products) {
      if (faker.datatype.boolean(0.7)) { // 70% of products have variants
        const variantCount = faker.number.int({ min: 1, max: 3 });
        
        for (let i = 0; i < variantCount; i++) {
          const variantPrice = product.price + faker.number.float({ min: -50, max: 100, fractionDigits: 2 });
          const discountPrice = product.discountPrice > 0 
            ? variantPrice * 0.1 
            : 0;

          variants.push({
            name: this.generateVariantName(),
            price: Math.max(variantPrice, 1), // Ensure positive price
            discountPrice,
            stock: faker.number.int({ min: 0, max: 50 }),
            attributes: this.generateVariantAttributes(),
            sku: faker.string.alphanumeric({ length: 8, casing: 'upper' }),
            isActive: faker.datatype.boolean(0.9),
            productId: product.id,
          });
        }
      }
    }

    const savedVariants = await this.variantRepository.save(variants);
    this.logger.log(`✅ Created ${savedVariants.length} variants`);
    return savedVariants;
  }

  private async seedOrders(users: User[]): Promise<Order[]> {
    this.logger.log('🛒 Seeding orders...');

    const orders: Partial<Order>[] = [];
    const activeUsers = users.filter(user => user.isActive);
    const BATCH_SIZE = 1000;
    const TARGET_ORDERS = 10000; // Target 10,000 orders
    
    this.logger.log(`🎯 Target: ${TARGET_ORDERS} orders from ${activeUsers.length} active users`);

    // Calculate orders per user to reach target
    const ordersPerUser = Math.ceil(TARGET_ORDERS / activeUsers.length);
    
    for (const user of activeUsers) {
      // Create more orders per user to reach target
      const orderCount = faker.number.int({ min: Math.floor(ordersPerUser * 0.5), max: ordersPerUser * 2 });
      
      for (let i = 0; i < orderCount; i++) {
        const totalAmount = faker.number.float({ min: 15, max: 2000, fractionDigits: 2 });
        const discountAmount = faker.number.float({ min: 0, max: totalAmount * 0.25, fractionDigits: 2 });
        const finalAmount = totalAmount - discountAmount;

        // Generate order from different time periods (last 2 years)
        const createdAt = faker.date.between({ 
          from: new Date(Date.now() - 2 * 365 * 24 * 60 * 60 * 1000), 
          to: new Date() 
        });

        orders.push({
          orderNumber: `ORD-${faker.string.alphanumeric({ length: 8, casing: 'upper' })}`,
          totalAmount,
          discountAmount,
          finalAmount,
          status: faker.helpers.arrayElement([
            'pending', 'confirmed', 'shipped', 'delivered', 'cancelled', 'refunded'
          ]),
          shippingAddress: this.generateAddress(),
          billingAddress: this.generateAddress(),
          notes: faker.datatype.boolean(0.2) ? faker.lorem.sentence() : null,
          userId: user.id,
          createdAt,
          updatedAt: createdAt,
        });

        // Save in batches
        if (orders.length >= BATCH_SIZE) {
          await this.orderRepository.save(orders);
          this.logger.log(`💾 Saved batch of ${orders.length} orders`);
          orders.length = 0;
        }
      }
    }

    // Save remaining orders
    if (orders.length > 0) {
      await this.orderRepository.save(orders);
      this.logger.log(`💾 Saved final batch of ${orders.length} orders`);
    }

    // Get total count
    const totalOrders = await this.orderRepository.count();
    this.logger.log(`✅ Created ${totalOrders} orders total`);
    
    return await this.orderRepository.find();
  }

  private async seedOrderItems(orders: Order[], products: Product[], variants: Variant[]) {
    this.logger.log('📋 Seeding order items...');

    const orderItems: Partial<OrderItem>[] = [];
    const BATCH_SIZE = 2000;
    let processedOrders = 0;

    this.logger.log(`🎯 Processing ${orders.length} orders for order items`);

    for (const order of orders) {
      const itemCount = faker.number.int({ min: 1, max: 8 }); // More items per order
      
      for (let i = 0; i < itemCount; i++) {
        const product = faker.helpers.arrayElement(products);
        const productVariants = variants.filter(v => v.productId === product.id);
        const variant = faker.datatype.boolean(0.4) && productVariants.length > 0
          ? faker.helpers.arrayElement(productVariants)
          : null;
        
        const quantity = faker.number.int({ min: 1, max: 5 });
        const unitPrice = variant ? variant.price : product.price;
        const totalPrice = unitPrice * quantity;

        orderItems.push({
          quantity,
          unitPrice,
          totalPrice,
          orderId: order.id,
          productId: product.id,
          variantId: variant?.id || null,
        });

        // Save in batches
        if (orderItems.length >= BATCH_SIZE) {
          await this.orderItemRepository.save(orderItems);
          this.logger.log(`💾 Saved batch of ${orderItems.length} order items`);
          orderItems.length = 0;
        }
      }

      processedOrders++;
      if (processedOrders % 1000 === 0) {
        this.logger.log(`📊 Processed ${processedOrders}/${orders.length} orders`);
      }
    }

    // Save remaining order items
    if (orderItems.length > 0) {
      await this.orderItemRepository.save(orderItems);
      this.logger.log(`💾 Saved final batch of ${orderItems.length} order items`);
    }

    // Get total count
    const totalOrderItems = await this.orderItemRepository.count();
    this.logger.log(`✅ Created ${totalOrderItems} order items total`);
  }

  // Helper methods for generating realistic data
  private generateProductName(categoryName: string): string {
    const prefixes = {
      'Electronics': ['Smart', 'Pro', 'Ultra', 'Premium', 'Advanced', 'Digital', 'Wireless', 'HD', '4K', 'Gaming'],
      'Clothing': ['Stylish', 'Comfortable', 'Premium', 'Classic', 'Modern', 'Casual', 'Formal', 'Vintage', 'Designer', 'Trendy'],
      'Books': ['Complete Guide to', 'Mastering', 'Introduction to', 'Advanced', 'Essential', 'Comprehensive', 'Ultimate', 'Practical'],
      'Home & Garden': ['Deluxe', 'Premium', 'Professional', 'Heavy Duty', 'Eco-Friendly', 'Compact', 'Multi-Purpose', 'Durable'],
      'Sports': ['Pro', 'Athletic', 'Performance', 'Training', 'Competition', 'Outdoor', 'Professional', 'Elite', 'Champion'],
      'Beauty': ['Luxury', 'Natural', 'Professional', 'Organic', 'Premium', 'Anti-Aging', 'Moisturizing', 'Nourishing'],
      'Automotive': ['Heavy Duty', 'Premium', 'Performance', 'Universal', 'OEM', 'Racing', 'Professional', 'Durable'],
      'Health & Wellness': ['Natural', 'Organic', 'Premium', 'Advanced', 'Professional', 'Clinical', 'Therapeutic'],
      'Toys & Games': ['Educational', 'Interactive', 'Premium', 'Classic', 'Electronic', 'Creative', 'Fun', 'Learning'],
      'Food & Beverages': ['Organic', 'Premium', 'Gourmet', 'Fresh', 'Natural', 'Artisan', 'Traditional', 'Healthy'],
      'Pet Supplies': ['Premium', 'Natural', 'Healthy', 'Deluxe', 'Professional', 'Nutritious', 'Safe', 'Quality'],
      'Office Supplies': ['Professional', 'Premium', 'Ergonomic', 'Efficient', 'Durable', 'Multi-Function', 'Compact'],
      'Musical Instruments': ['Professional', 'Premium', 'Acoustic', 'Electric', 'Digital', 'Studio', 'Concert', 'Vintage'],
      'Jewelry & Watches': ['Luxury', 'Premium', 'Classic', 'Elegant', 'Designer', 'Vintage', 'Modern', 'Exclusive'],
      'Travel & Luggage': ['Lightweight', 'Durable', 'Premium', 'Professional', 'Compact', 'Expandable', 'Security'],
    };

    const prefix = faker.helpers.arrayElement(prefixes[categoryName] || ['Premium']);
    const productName = faker.commerce.productName();
    return `${prefix} ${productName}`;
  }

  private generateProductImages(): string[] {
    const imageCount = faker.number.int({ min: 1, max: 4 });
    return Array.from({ length: imageCount }, () => 
      faker.image.url({ width: 800, height: 600 })
    );
  }

  private generateSpecifications(categoryName: string): Record<string, any> {
    const specs = {
      'Electronics': {
        brand: faker.company.name(),
        model: faker.string.alphanumeric({ length: 6, casing: 'upper' }),
        warranty: `${faker.number.int({ min: 1, max: 3 })} years`,
        color: faker.color.human(),
        connectivity: faker.helpers.arrayElement(['WiFi', 'Bluetooth', 'USB', 'Wireless']),
      },
      'Clothing': {
        material: faker.helpers.arrayElement(['Cotton', 'Polyester', 'Wool', 'Silk', 'Linen', 'Denim', 'Leather']),
        size: faker.helpers.arrayElement(['XS', 'S', 'M', 'L', 'XL', 'XXL']),
        color: faker.color.human(),
        care: 'Machine washable',
        season: faker.helpers.arrayElement(['Spring', 'Summer', 'Fall', 'Winter', 'All Season']),
      },
      'Books': {
        author: faker.person.fullName(),
        publisher: faker.company.name(),
        pages: faker.number.int({ min: 100, max: 800 }),
        language: faker.helpers.arrayElement(['English', 'Spanish', 'French', 'German']),
        isbn: faker.string.numeric({ length: 13 }),
        genre: faker.helpers.arrayElement(['Fiction', 'Non-Fiction', 'Biography', 'Science', 'History']),
      },
      'Automotive': {
        brand: faker.company.name(),
        compatibility: faker.helpers.arrayElement(['Universal', 'Toyota', 'Honda', 'Ford', 'BMW']),
        material: faker.helpers.arrayElement(['Steel', 'Aluminum', 'Plastic', 'Rubber']),
        warranty: `${faker.number.int({ min: 1, max: 5 })} years`,
      },
      'Health & Wellness': {
        brand: faker.company.name(),
        type: faker.helpers.arrayElement(['Supplement', 'Vitamin', 'Protein', 'Herbal']),
        servings: faker.number.int({ min: 30, max: 120 }),
        ingredients: faker.helpers.arrayElement(['Natural', 'Organic', 'Synthetic', 'Plant-based']),
      },
      'Toys & Games': {
        brand: faker.company.name(),
        ageRange: faker.helpers.arrayElement(['3+', '6+', '12+', '18+', 'Adult']),
        players: faker.helpers.arrayElement(['1', '2-4', '2-6', '4+', 'Solo']),
        material: faker.helpers.arrayElement(['Plastic', 'Wood', 'Metal', 'Fabric']),
      },
      'Food & Beverages': {
        brand: faker.company.name(),
        type: faker.helpers.arrayElement(['Organic', 'Natural', 'Processed', 'Fresh']),
        origin: faker.location.country(),
        expiry: faker.helpers.arrayElement(['6 months', '1 year', '2 years', '3 years']),
      },
      'Pet Supplies': {
        brand: faker.company.name(),
        petType: faker.helpers.arrayElement(['Dog', 'Cat', 'Bird', 'Fish', 'Small Animal']),
        size: faker.helpers.arrayElement(['Small', 'Medium', 'Large', 'XL']),
        material: faker.helpers.arrayElement(['Plastic', 'Metal', 'Fabric', 'Wood']),
      },
      'Office Supplies': {
        brand: faker.company.name(),
        type: faker.helpers.arrayElement(['Stationery', 'Electronics', 'Furniture', 'Storage']),
        material: faker.helpers.arrayElement(['Plastic', 'Metal', 'Wood', 'Paper']),
        color: faker.color.human(),
      },
      'Musical Instruments': {
        brand: faker.company.name(),
        type: faker.helpers.arrayElement(['String', 'Wind', 'Percussion', 'Electronic']),
        level: faker.helpers.arrayElement(['Beginner', 'Intermediate', 'Professional']),
        material: faker.helpers.arrayElement(['Wood', 'Metal', 'Plastic', 'Composite']),
      },
      'Jewelry & Watches': {
        brand: faker.company.name(),
        material: faker.helpers.arrayElement(['Gold', 'Silver', 'Platinum', 'Stainless Steel', 'Leather']),
        style: faker.helpers.arrayElement(['Classic', 'Modern', 'Vintage', 'Sport', 'Luxury']),
        warranty: `${faker.number.int({ min: 1, max: 3 })} years`,
      },
      'Travel & Luggage': {
        brand: faker.company.name(),
        size: faker.helpers.arrayElement(['Carry-on', 'Medium', 'Large', 'XL']),
        material: faker.helpers.arrayElement(['Hard Shell', 'Soft Shell', 'Leather', 'Canvas']),
        wheels: faker.helpers.arrayElement(['2 Wheels', '4 Wheels', 'Spinner']),
      },
    };

    return specs[categoryName] || {
      brand: faker.company.name(),
      color: faker.color.human(),
      weight: `${faker.number.float({ min: 0.1, max: 10, fractionDigits: 1 })} kg`,
      material: faker.helpers.arrayElement(['Plastic', 'Metal', 'Wood', 'Fabric']),
    };
  }

  private generateVariantName(): string {
    const colors = ['Red', 'Blue', 'Green', 'Black', 'White', 'Gray', 'Yellow', 'Purple'];
    const sizes = ['Small', 'Medium', 'Large', 'XL', '32GB', '64GB', '128GB'];
    
    return faker.helpers.arrayElement([
      ...colors,
      ...sizes,
      `${faker.helpers.arrayElement(colors)} ${faker.helpers.arrayElement(sizes)}`,
    ]);
  }

  private generateVariantAttributes(): Record<string, any> {
    return {
      color: faker.color.human(),
      size: faker.helpers.arrayElement(['S', 'M', 'L', 'XL']),
      material: faker.helpers.arrayElement(['Cotton', 'Polyester', 'Wool']),
    };
  }

  private generateAddress(): Record<string, any> {
    return {
      street: faker.location.streetAddress(),
      city: faker.location.city(),
      state: faker.location.state(),
      zipCode: faker.location.zipCode(),
      country: faker.location.country(),
      phone: faker.phone.number(),
    };
  }
}
