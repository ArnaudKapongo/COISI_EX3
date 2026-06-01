import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsObject, IsString } from 'class-validator';
import { EcommerceEventType } from '../../domain/ecommerce-event.type';

export class ReceiveEventDto {
  @ApiProperty({
    example: 'event_001',
    description:
      'Identifiant unique de l’événement, utilisé pour la déduplication',
  })
  @IsString()
  @IsNotEmpty()
  eventId!: string;

  @ApiProperty({
    enum: EcommerceEventType,
    example: EcommerceEventType.ORDER_PLACED,
    description: 'Type d’événement e-commerce',
  })
  @IsEnum(EcommerceEventType)
  type!: EcommerceEventType;

  @ApiProperty({
    example: 'user_123',
    description: 'Identifiant de l’utilisateur concerné par l’événement',
  })
  @IsString()
  @IsNotEmpty()
  userId!: string;

  @ApiProperty({
    example: {
      orderNumber: 'CMD-001',
      totalAmount: 79.99,
    },
    description: 'Données métier associées à l’événement',
  })
  @IsObject()
  payload!: Record<string, unknown>;
}