# 🌱 Database Seeding

This folder contains database seeding functionality to populate your PostgreSQL database with sample data for development and testing.

## 📊 What Gets Seeded

### Users (101 total)
- **1 Admin user**: `admin@ecommerce.com` / `admin123`
- **100 Regular users**: Random fake users with realistic data

### Categories (15 total)
- Electronics, Clothing, Books, Home & Garden, Sports, Beauty
- Automotive, Health & Wellness, Toys & Games, Food & Beverages
- Pet Supplies, Office Supplies, Musical Instruments, Jewelry & Watches, Travel & Luggage

### Products (~5,000 total)
- **~333 products per category**
- Realistic names, descriptions, prices ($5-$2000)
- Product images, detailed specifications
- Stock levels (0-500), ratings, reviews
- 15% products marked as featured
- Processed in batches for performance

### Variants (~3,500 total)
- **70% of products have 1-3 variants**
- Different colors, sizes, materials
- Unique SKUs and pricing
- Stock levels per variant

### Orders (~10,000 total)
- **Multiple orders per active user over 2 years**
- Realistic order numbers, amounts ($15-$2000)
- Shipping/billing addresses
- Various order statuses (pending, confirmed, shipped, delivered, cancelled, refunded)
- Historical data spanning 2 years
- Processed in batches for performance

### Order Items (~50,000 total)
- **1-8 items per order**
- Links products/variants to orders
- Quantities (1-5) and pricing
- Processed in batches for performance

## 🚀 How to Use

### Prerequisites
```bash
# Make sure PostgreSQL is running
docker-compose up -d postgres

# Install dependencies
pnpm install
```

### Run Seeding
```bash
# Development seeding
pnpm run seed

# Production seeding (after build)
pnpm run build
pnpm run seed:prod
```

### Verify Results
```bash
# Connect to database
psql -h localhost -p 5433 -U postgres -d ecommerce_db

# Check data
SELECT 'users' as table_name, count(*) as count FROM users
UNION ALL
SELECT 'categories', count(*) FROM categories  
UNION ALL
SELECT 'products', count(*) FROM products
UNION ALL
SELECT 'variants', count(*) FROM variants
UNION ALL
SELECT 'orders', count(*) FROM orders
UNION ALL
SELECT 'order_items', count(*) FROM order_items;
```

## 🔧 Customization

### Modify Seed Data
Edit `src/seeds/seed.service.ts`:

```typescript
// Change number of users
...Array.from({ length: 200 }, () => ({ // 200 users instead of 100

// Adjust target products
const TARGET_PRODUCTS = 10000; // 10K products instead of 5K

// Adjust target orders  
const TARGET_ORDERS = 20000; // 20K orders instead of 10K

// Change batch sizes for performance
const BATCH_SIZE = 1000; // Larger batches
```

### Add New Entity Seeding
1. Import the entity in `seed.module.ts`
2. Add repository injection in `seed.service.ts`
3. Create seed method following existing patterns
4. Call it in `seedAll()` method

## 📝 Sample Data Details

### Admin User
- **Email**: admin@ecommerce.com
- **Password**: admin123
- **Role**: admin
- **Status**: Active & Verified

### Product Categories
Each category includes:
- Unique name and description
- High-quality Unsplash images
- Active status

### Realistic Products
- Category-specific naming (e.g., "Smart Premium Laptop" for Electronics)
- Faker-generated descriptions
- Price ranges: $10 - $1000
- 30% chance of discount pricing
- Stock levels: 0-100 units
- Ratings: 1-5 stars with review counts
- Multiple product images
- Category-specific specifications

### Order Simulation
- Orders distributed across active users
- Realistic order numbers (ORD-XXXXXXXX)
- Various order statuses (pending, confirmed, shipped, delivered, cancelled)
- Complete shipping/billing addresses
- Order items with proper pricing calculations

## ⚠️ Important Notes

1. **Data Clearing**: Seeding clears ALL existing data first
2. **Foreign Keys**: Seeding respects entity relationships
3. **Passwords**: All user passwords are hashed automatically
4. **UUIDs**: All IDs are generated as UUIDs
5. **Realistic Data**: Uses Faker.js for realistic fake data

## 🐛 Troubleshooting

### Connection Issues
```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# Check connection
psql -h localhost -p 5433 -U postgres -d ecommerce_db -c "SELECT 1;"
```

### Seeding Fails
```bash
# Check logs for specific errors
pnpm run seed

# Common issues:
# - Database not running
# - Wrong connection parameters
# - Entity relationship errors
```

### Reset Database
```bash
# Stop app, clear data, reseed
docker-compose restart postgres
pnpm run seed
```

Happy seeding! 🌱
