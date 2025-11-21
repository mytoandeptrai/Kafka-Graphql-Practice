import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor(private configService: ConfigService) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('email.host'),
      port: this.configService.get<number>('email.port'),
      secure: this.configService.get<boolean>('email.secure'),
      auth: {
        user: this.configService.get<string>('email.user'),
        pass: this.configService.get<string>('email.pass'),
      },
    });
  }

  async sendVerificationEmail(email: string, token: string, firstName: string): Promise<void> {
    const verificationUrl = `${this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000'}/verify-email?token=${token}`;

    const mailOptions = {
        from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
        to: email,
        subject: 'Email Verification - E-Commerce',
        html: `
         <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
           <h2 style="color: #333;">Hi ${firstName}!</h2>
             <p>To verify your E-Commerce account, please click the button below:</p>
          <div style="text-align: center; margin: 30px 0;">
          <a href="${verificationUrl}" 
           style="background-color: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
          Verify My Email Address
        </a>
      </div>
      <p>Or copy and paste the following link into your browser:</p>
      <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
      <p>This link will be valid for 24 hours.</p>
      <p>If you did not request this action, you can safely ignore this email.</p>
      <hr>
      <p style="color: #666; font-size: 12px;">This email was sent automatically.</p>
      </div>`,
     };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Verification email sent to ${email}`);
    } catch (error) {
      console.error(`❌ Failed to send verification email to ${email}:`, error);
      throw new Error('Failed to send email');
    }
  }

  async sendPasswordResetEmail(email: string, token: string, firstName: string): Promise<void> {
    const resetUrl = `${this.configService.get<string>('FRONTEND_URL') || 'http://localhost:3000'}/reset-password?token=${token}`;

    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: email,
      subject: 'Password Reset - E-Commerce',
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Hello ${firstName}!</h2>
        <p>To reset your password, please click the button below:</p>
      <div style="text-align: center; margin: 30px 0;">
      <a href="${resetUrl}" 
         style="background-color: #dc3545; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; display: inline-block;">
        Reset My Password
      </a>
     </div>
     <p>Or copy and paste the following link into your browser:</p>
     <p style="word-break: break-all; color: #666;">${resetUrl}</p>
     <p>This link will be valid for 1 hour.</p>
     <p>If you did not request this action, you can safely ignore this email.</p>
     <hr>
     <p style="color: #666; font-size: 12px;">This email was sent automatically.</p>
    </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Password reset email sent to ${email}`);
    } catch (error) {
      console.error(`❌ Failed to send password reset email to ${email}:`, error);
      throw new Error('Failed to send email');
    }
  }

  // 🚀 Kafka Integration Methods - Added for Kafka Consumer
  async sendOrderCreatedEmail(orderData: {
    orderId: string;
    customerEmail: string;
    customerName: string;
    totalAmount: number;
    itemCount: number;
    status: string;
  }) {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: orderData.customerEmail,
      subject: `Order Confirmation - ${orderData.orderId}`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Dear ${orderData.customerName}!</h2>
        <p>Thank you for your order! Your order ${orderData.orderId} has been created successfully.</p>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333; margin-top: 0;">Order Details:</h3>
          <p><strong>Order ID:</strong> ${orderData.orderId}</p>
          <p><strong>Total Amount:</strong> $${orderData.totalAmount}</p>
          <p><strong>Items:</strong> ${orderData.itemCount} item(s)</p>
          <p><strong>Status:</strong> ${orderData.status}</p>
        </div>
        
        <p>We'll send you another email when your order is processed.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">Best regards,<br>E-commerce Team</p>
      </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Order created email sent to ${orderData.customerEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send order created email to ${orderData.customerEmail}:`, error);
      // Don't throw error to avoid breaking the flow
    }
  }

  async sendOrderPaidEmail(orderData: {
    orderId: string;
    customerEmail: string;
    customerName: string;
    totalAmount: number;
    paymentMethod: string;
    paidAt: Date;
  }) {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: orderData.customerEmail,
      subject: `Payment Confirmed - ${orderData.orderId}`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #28a745;">Payment Confirmed!</h2>
        <p>Dear ${orderData.customerName},</p>
        <p>Great news! Your payment has been confirmed.</p>
        
        <div style="background-color: #d4edda; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #28a745;">
          <h3 style="color: #155724; margin-top: 0;">Payment Details:</h3>
          <p><strong>Order ID:</strong> ${orderData.orderId}</p>
          <p><strong>Amount Paid:</strong> $${orderData.totalAmount}</p>
          <p><strong>Payment Method:</strong> ${orderData.paymentMethod}</p>
          <p><strong>Paid At:</strong> ${orderData.paidAt.toLocaleString()}</p>
        </div>
        
        <p>Your order is now being processed and will be shipped soon.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">Best regards,<br>E-commerce Team</p>
      </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Order paid email sent to ${orderData.customerEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send order paid email to ${orderData.customerEmail}:`, error);
    }
  }

  async sendOrderShippedEmail(orderData: {
    orderId: string;
    customerEmail: string;
    customerName: string;
    trackingNumber?: string;
    shippedAt: Date;
  }) {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: orderData.customerEmail,
      subject: `Order Shipped - ${orderData.orderId}`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #17a2b8;">Your Order is on the Way! 📦</h2>
        <p>Dear ${orderData.customerName},</p>
        <p>Exciting news! Your order has been shipped.</p>
        
        <div style="background-color: #d1ecf1; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #17a2b8;">
          <h3 style="color: #0c5460; margin-top: 0;">Shipping Details:</h3>
          <p><strong>Order ID:</strong> ${orderData.orderId}</p>
          <p><strong>Tracking Number:</strong> ${orderData.trackingNumber || 'N/A'}</p>
          <p><strong>Shipped At:</strong> ${orderData.shippedAt.toLocaleString()}</p>
        </div>
        
        ${orderData.trackingNumber ? '<p>You can track your package using the tracking number above.</p>' : ''}
        <hr>
        <p style="color: #666; font-size: 12px;">Best regards,<br>E-commerce Team</p>
      </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Order shipped email sent to ${orderData.customerEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send order shipped email to ${orderData.customerEmail}:`, error);
    }
  }

  async sendOrderStatusChangedEmail(orderData: {
    orderId: string;
    customerEmail: string;
    customerName: string;
    oldStatus: string;
    newStatus: string;
    timestamp: string;
  }) {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: orderData.customerEmail,
      subject: `Order Status Update - ${orderData.orderId}`,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Order Status Update</h2>
        <p>Dear ${orderData.customerName},</p>
        <p>Your order status has been updated.</p>
        
        <div style="background-color: #f8f9fa; padding: 20px; border-radius: 5px; margin: 20px 0;">
          <h3 style="color: #333; margin-top: 0;">Status Update:</h3>
          <p><strong>Order ID:</strong> ${orderData.orderId}</p>
          <p><strong>Previous Status:</strong> <span style="color: #6c757d;">${orderData.oldStatus}</span></p>
          <p><strong>New Status:</strong> <span style="color: #28a745;">${orderData.newStatus}</span></p>
          <p><strong>Updated At:</strong> ${new Date(orderData.timestamp).toLocaleString()}</p>
        </div>
        
        <p>Thank you for your patience.</p>
        <hr>
        <p style="color: #666; font-size: 12px;">Best regards,<br>E-commerce Team</p>
      </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Order status changed email sent to ${orderData.customerEmail}`);
    } catch (error) {
      console.error(`❌ Failed to send order status changed email to ${orderData.customerEmail}:`, error);
    }
  }

  async sendStockAlertEmail(stockData: {
    productId: string;
    productName: string;
    oldStock: number;
    newStock: number;
    operation: string;
    quantity: number;
    timestamp: string;
    isLowStock: boolean;
    isOutOfStock: boolean;
  }) {
    // Only send email for low stock or out of stock alerts
    if (stockData.isLowStock || stockData.isOutOfStock) {
      const alertType = stockData.isOutOfStock ? 'OUT_OF_STOCK' : 'LOW_STOCK';
      const alertColor = stockData.isOutOfStock ? '#dc3545' : '#ffc107';
      const adminEmail = this.configService.get<string>('ADMIN_EMAIL') || 'admin@ecommerce.com';
      
      const mailOptions = {
        from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
        to: adminEmail,
        subject: `${alertType} Alert - ${stockData.productName}`,
        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: ${alertColor};">${stockData.isOutOfStock ? '🚨 URGENT: Out of Stock!' : '⚠️ WARNING: Low Stock!'}</h2>
          <p>Dear Admin,</p>
          <p>${stockData.isOutOfStock ? 'URGENT: Product is out of stock!' : 'WARNING: Product stock is low!'}</p>
          
          <div style="background-color: ${stockData.isOutOfStock ? '#f8d7da' : '#fff3cd'}; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid ${alertColor};">
            <h3 style="color: #333; margin-top: 0;">Product Details:</h3>
            <p><strong>Product ID:</strong> ${stockData.productId}</p>
            <p><strong>Product Name:</strong> ${stockData.productName}</p>
            <p><strong>Previous Stock:</strong> ${stockData.oldStock}</p>
            <p><strong>Current Stock:</strong> <span style="color: ${alertColor}; font-weight: bold;">${stockData.newStock}</span></p>
            <p><strong>Operation:</strong> ${stockData.operation} ${stockData.quantity}</p>
            <p><strong>Updated At:</strong> ${new Date(stockData.timestamp).toLocaleString()}</p>
          </div>
          
          <p style="color: ${alertColor}; font-weight: bold;">
            ${stockData.isOutOfStock ? 'Please restock immediately!' : 'Consider restocking soon.'}
          </p>
          <hr>
          <p style="color: #666; font-size: 12px;">Best regards,<br>System Alert</p>
        </div>`
      };

      try {
        await this.transporter.sendMail(mailOptions);
        console.log(`✅ Stock alert email sent to ${adminEmail}`);
      } catch (error) {
        console.error(`❌ Failed to send stock alert email to ${adminEmail}:`, error);
      }
    }
  }

  async sendTestEmail(to: string, subject: string, content: string) {
    const mailOptions = {
      from: this.configService.get<string>('SMTP_FROM') || 'noreply@ecommerce.com',
      to: to,
      subject: subject,
      html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #333;">Test Email</h2>
        <p>${content}</p>
        <hr>
        <p style="color: #666; font-size: 12px;">Sent At: ${new Date().toLocaleString()}</p>
      </div>`
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`✅ Test email sent to ${to}`);
    } catch (error) {
      console.error(`❌ Failed to send test email to ${to}:`, error);
    }
  }
}
