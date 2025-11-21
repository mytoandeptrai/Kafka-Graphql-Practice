import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { ObjectType, Field, ID } from '@nestjs/graphql';
import GraphQLJSON from 'graphql-type-json';

import { User } from '../../users/entities/user.entity';
import { OrderItem } from './order-item.entity';

@ObjectType()
@Entity('orders')
export class Order {
  @Field(() => ID)
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Field()
  @Column({ unique: true })
  orderNumber: string;

  @Field()
  @Column('numeric', { precision: 10, scale: 2 })
  totalAmount: number;

  @Field()
  @Column('numeric', { precision: 10, scale: 2, default: 0 })
  discountAmount: number;

  @Field()
  @Column('numeric', { precision: 10, scale: 2 })
  finalAmount: number;

  @Field()
  @Column({ default: 'pending' })
  status: string;

  @Field(() => GraphQLJSON)
  @Column('jsonb')
  shippingAddress: Record<string, any>;

  @Field(() => GraphQLJSON)
  @Column('jsonb')
  billingAddress: Record<string, any>;

  @Field()
  @Column({ nullable: true })
  notes: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  customerName: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  customerEmail: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  customerPhone: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  paymentMethod: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  trackingNumber: string;

  @Field({ nullable: true })
  @Column({ nullable: true })
  paidAt: Date;

  @Field({ nullable: true })
  @Column({ nullable: true })
  shippedAt: Date;

  @Field()
  @CreateDateColumn()
  createdAt: Date;

  @Field()
  @UpdateDateColumn()
  updatedAt: Date;

  @Field(() => User)
  @ManyToOne(() => User, (user) => user.orders)
  user: User;

  @Field()
  @Column()
  userId: string;

  @Field(() => [OrderItem], { nullable: true })
  @OneToMany(() => OrderItem, (orderItem) => orderItem.order)
  orderItems: OrderItem[];
}
