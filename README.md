# Kafka GraphQL Practice

A comprehensive practice project demonstrating Kafka integration with GraphQL using NestJS, featuring real-time event-driven architecture, PostgreSQL database, and modern web technologies.

## 🎯 Project Overview

This project serves as a hands-on learning platform for understanding Kafka message queues, GraphQL APIs, and microservices architecture. It implements a complete e-commerce backend with real-time event processing, email notifications, and comprehensive CRUD operations.

## ✨ Key Features

- **🚀 NestJS Framework** - Scalable Node.js framework with TypeScript
- **📊 GraphQL API** - Apollo Server with type-safe schema
- **🔄 Kafka Integration** - Event-driven architecture with producers and consumers
- **🗄️ PostgreSQL Database** - Robust relational database with TypeORM
- **🔐 JWT Authentication** - Secure token-based authentication
- **👥 Role-Based Access Control** - Admin and user role management
- **📧 Email Notifications** - Automated email system with event triggers
- **🐳 Docker Support** - Containerized development environment
- **📈 Real-time Events** - Order processing, stock updates, and notifications
- **🛡️ Data Validation** - Comprehensive input validation with class-validator

## 🛠️ Technology Stack

| Category | Technologies |
|----------|-------------|
| **Backend** | NestJS, TypeScript, Node.js |
| **Database** | PostgreSQL, TypeORM, Redis |
| **API** | GraphQL, Apollo Server |
| **Message Queue** | Apache Kafka |
| **Authentication** | JWT, Passport |
| **Email** | Nodemailer |
| **Containerization** | Docker, Docker Compose |
| **Validation** | Class Validator, Class Transformer |

## 📋 Prerequisites

Before running this project, ensure you have the following installed:

- **Node.js** (v18 or higher)
- **Docker & Docker Compose**
- **Git**
- **pnpm** (recommended) or npm/yarn

## 🚀 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/mytoandeptrai/Kafka-Graphql-Practice.git
cd Kafka-Graphql-Practice
```

### 2. Install Dependencies

```bash
pnpm install
# or
npm install
```

### 3. Environment Setup

Create a `.env` file in the root directory:

```env
# Application Configuration
NODE_ENV=development
PORT=3000
API_PREFIX=api

# Database Configuration
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5433
DB_USERNAME=postgres
DB_PASSWORD=postgres
DB_DATABASE=kafka_graphql_practice
DB_SYNCHRONIZE=true
DB_LOGGING=false

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=24h

# Email Configuration (Gmail Example)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
SMTP_FROM=noreply@kafkagraphql.com
FRONTEND_URL=http://localhost:3000

# Kafka Configuration
KAFKA_BROKERS=localhost:9094
KAFKA_CLIENT_ID=kafka-graphql-practice
KAFKAJS_NO_PARTITIONER_WARNING=1

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6380
REDIS_PASSWORD=

# Admin Configuration
ADMIN_EMAIL=admin@kafkagraphql.com

# CORS Configuration
CORS_ORIGIN=http://localhost:3000
```

### 4. Start Infrastructure Services

```bash
# Start PostgreSQL, Redis, Kafka, and Kafka UI
docker-compose up -d postgres redis kafka kafka-ui
```

### 5. Run the Application

```bash
# Development mode with hot reload
pnpm start:dev

# Production mode
pnpm build
pnpm start:prod
```

## 🌐 Access Points

Once the application is running, you can access:

- **GraphQL Playground**: http://localhost:3000/graphql
- **Kafka UI**: http://localhost:8080
- **Application**: http://localhost:3000

## 🔐 Authentication Flow

### User Registration

```graphql
mutation RegisterUser {
  createUser(createUserDto: {
    email: "john.doe@example.com"
    firstName: "John"
    lastName: "Doe"
    username: "johndoe"
    password: "SecurePass123!"
  }) {
    id
    email
    firstName
    lastName
    username
    role
    isActive
    isEmailVerified
    createdAt
  }
}
```

### User Login

```graphql
mutation LoginUser {
  login(loginDto: {
    email: "john.doe@example.com"
    password: "SecurePass123!"
  })
}
```

**Response:**
```json
{
  "data": {
    "login": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Email Verification

```graphql
mutation VerifyEmail {
  verifyEmail(verifyEmailDto: {
    token: "verification-token-here"
  })
}
```

## 📊 Core API Operations

### 🏷️ Category Management

#### Create Category (Admin Only)

```graphql
mutation CreateCategory {
  createCategory(createCategoryDto: {
    name: "Electronics"
    description: "Latest electronic devices and gadgets"
    image: "https://example.com/electronics.jpg"
  }) {
    id
    name
    description
    image
    isActive
    createdAt
  }
}
```

#### Get All Categories

```graphql
query GetCategories {
  categories {
    id
    name
    description
    image
    isActive
    products {
      id
      name
      price
      stock
    }
  }
}
```

### 📦 Product Management

#### Create Product (Admin Only)

```graphql
mutation CreateProduct {
  createProduct(createProductDto: {
    name: "MacBook Pro M3"
    description: "Apple MacBook Pro 14-inch with M3 chip"
    price: 1999.99
    discountPrice: 1799.99
    stock: 25
    isActive: true
    isFeatured: true
    images: [
      "https://example.com/macbook-1.jpg",
      "https://example.com/macbook-2.jpg"
    ]
    specifications: {
      "processor": "Apple M3",
      "memory": "16GB",
      "storage": "512GB SSD",
      "display": "14-inch Liquid Retina XDR"
    }
    categoryId: "category-id-here"
  }) {
    id
    name
    description
    price
    discountPrice
    stock
    rating
    reviewCount
    images
    specifications
    category {
      id
      name
    }
  }
}
```

#### Update Product Stock

```graphql
mutation IncreaseStock {
  increaseStock(productId: "product-id-here", quantity: 10) {
    id
    name
    stock
    updatedAt
  }
}

mutation DecreaseStock {
  decreaseStock(productId: "product-id-here", quantity: 5) {
    id
    name
    stock
    updatedAt
  }
}
```

### 🛒 Order Management

#### Create Order with Kafka Events

```graphql
mutation CreateOrderWithEvents {
  createOrderWithEvents(createOrderDto: {
    totalAmount: 1999.99
    discountAmount: 200.00
    finalAmount: 1799.99
    shippingAddress: {
      "firstName": "John",
      "lastName": "Doe",
      "address": "123 Tech Street",
      "city": "San Francisco",
      "state": "CA",
      "country": "USA",
      "postalCode": "94105",
      "phone": "+1-555-0123"
    }
    billingAddress: {
      "firstName": "John",
      "lastName": "Doe",
      "address": "123 Tech Street",
      "city": "San Francisco",
      "state": "CA",
      "country": "USA",
      "postalCode": "94105",
      "phone": "+1-555-0123"
    }
    notes: "Please handle with care - fragile electronics"
    orderItems: [
      {
        productId: "product-id-here"
        quantity: 1
        unitPrice: 1799.99
        totalPrice: 1799.99
      }
    ]
  }) {
    id
    orderNumber
    totalAmount
    finalAmount
    status
    createdAt
    user {
      id
      firstName
      lastName
      email
    }
    orderItems {
      id
      quantity
      unitPrice
      totalPrice
      product {
        id
        name
      }
    }
  }
}
```

#### Process Order Payment

```graphql
mutation PayOrder {
  payOrder(orderId: "order-id-here", paymentMethod: "credit_card") {
    id
    orderNumber
    status
    paymentMethod
    updatedAt
  }
}
```

#### Ship Order

```graphql
mutation ShipOrder {
  shipOrder(orderId: "order-id-here", trackingNumber: "TRK123456789") {
    id
    orderNumber
    status
    trackingNumber
    updatedAt
  }
}
```

## 🔄 Kafka Event System

### Event Topics

| Topic | Description | Producers | Consumers |
|-------|-------------|-----------|-----------|
| `order-events` | Order lifecycle events | OrdersService | EmailConsumer |
| `product-events` | Product stock updates | ProductsService | EmailConsumer |

### Event Types

#### Order Events
- `ORDER_CREATED` - New order placed
- `ORDER_PAID` - Payment processed
- `ORDER_SHIPPED` - Order shipped
- `ORDER_STATUS_CHANGED` - Status updated

#### Product Events
- `STOCK_UPDATED` - Stock quantity changed

### Testing Kafka Flow

```graphql
mutation TestKafkaFlow {
  testKafkaFlow
}
```

This mutation will:
1. Create a test product
2. Update stock levels (triggers product events)
3. Create an order (triggers order events)
4. Process payment (triggers more events)
5. Ship the order (triggers shipping events)

## 🧪 Testing & Development

### Seed Sample Data

```bash
# Seed the database with sample data
pnpm seed
```

### Run Tests

```bash
# Unit tests
pnpm test

# End-to-end tests
pnpm test:e2e

# Test coverage
pnpm test:cov
```

### Development Tools

```bash
# Start with file watching
pnpm start:dev

# Build for production
pnpm build

# Start production server
pnpm start:prod

# Lint code
pnpm lint

# Format code
pnpm format
```

## 🐳 Docker Deployment

### Using Docker Compose

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f app

# Stop all services
docker-compose down

# Rebuild and start
docker-compose up -d --build
```

### Individual Service Management

```bash
# Start only infrastructure
docker-compose up -d postgres redis kafka kafka-ui

# Start the application
docker-compose up -d app
```

## 📁 Project Architecture

```
src/
├── auth/                   # Authentication & Authorization
│   ├── guards/            # JWT & Role guards
│   ├── strategies/        # Passport strategies
│   ├── decorators/        # Custom decorators
│   └── dto/              # Auth DTOs
├── users/                 # User management
├── products/              # Product catalog
├── variants/              # Product variants
├── categories/            # Product categories
├── orders/                # Order processing
├── email/                 # Email notifications
│   ├── email.service.ts   # Email sending logic
│   └── email.consumer.ts  # Kafka event consumer
├── kafka/                 # Kafka integration
│   ├── utils/            # Kafka utilities
│   │   ├── kafka.config.ts
│   │   ├── kafka.producer.ts
│   │   └── kafka.consumer.ts
│   └── types/            # Kafka type definitions
├── config/               # Application configuration
├── seeds/                # Database seeders
└── main.ts              # Application bootstrap
```

## 🔧 Configuration Guide

### Database Configuration

The application uses PostgreSQL with TypeORM. Key configurations:

- **Synchronization**: Enabled in development (`DB_SYNCHRONIZE=true`)
- **Logging**: Configurable via `DB_LOGGING`
- **Connection pooling**: Automatic with TypeORM

### Kafka Configuration

- **Brokers**: Configure multiple brokers for production
- **Client ID**: Unique identifier for the application
- **Consumer Groups**: Separate groups for different services

### Email Configuration

Supports various SMTP providers:

- **Gmail**: Use app passwords with 2FA enabled
- **SendGrid**: Configure API key
- **Custom SMTP**: Any SMTP-compatible service

## 🚀 Production Deployment

### Environment Variables for Production

```env
NODE_ENV=production
DB_SYNCHRONIZE=false
DB_LOGGING=false
JWT_SECRET=your-production-secret-key
EMAIL_SECURE=true
```

### Performance Considerations

- Enable database connection pooling
- Configure Kafka for high throughput
- Implement proper logging and monitoring
- Use Redis for caching (if needed)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the GPL-3.0 License - see the [LICENSE.md](LICENSE.md) file for details.

## 🆘 Troubleshooting

### Common Issues

**Kafka Connection Issues**
```bash
# Check if Kafka is running
docker-compose ps kafka

# View Kafka logs
docker-compose logs kafka
```

**Database Connection Issues**
```bash
# Check PostgreSQL status
docker-compose ps postgres

# Connect to database
docker-compose exec postgres psql -U postgres -d kafka_graphql_practice
```

**Email Not Sending**
- Verify SMTP credentials
- Check firewall settings
- Enable "Less secure app access" for Gmail (or use app passwords)

## 📞 Support

For questions, issues, or contributions:

- **GitHub Issues**: [Create an issue](https://github.com/mytoandeptrai/Kafka-Graphql-Practice/issues)
- **Documentation**: Check this README and inline code comments
- **Community**: Join discussions in the repository

---

**Happy Coding! 🚀**