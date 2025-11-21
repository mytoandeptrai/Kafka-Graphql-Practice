import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Module } from '@nestjs/common';

import { SeedModule } from './seed.module';
import { SeedService } from './seed.service';
import configuration from '../config/configuration';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => {
        const config = configuration();
        return {
          type: 'postgres',
          host: config.database.host,
          port: config.database.port,
          username: config.database.username,
          password: config.database.password,
          database: config.database.database,
          entities: [__dirname + '/../**/*.entity{.ts,.js}'],
          synchronize: true,
          logging: false,
        };
      },
    }),
    SeedModule,
  ],
})
class SeedApp {}

async function bootstrap() {
  console.log('🌱 Starting database seeding...');
  
  try {
    const app = await NestFactory.createApplicationContext(SeedApp);
    const seedService = app.get(SeedService);
    
    await seedService.seedAll();
    
    await app.close();
    console.log('✅ Seeding completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

bootstrap();
