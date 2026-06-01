import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { HandleCommerceEventUseCase } from '../application/use-cases/handle-commerce-event.use-case';
import { ReceiveEventDto } from './dto/receive-event.dto';

@ApiTags('events')
@Controller('events')
export class NotificationsController {
  constructor(
    private readonly handleCommerceEventUseCase: HandleCommerceEventUseCase,
  ) { }

  @Post()
  @ApiOperation({
    summary: 'Recevoir un événement e-commerce',
    description:
      'Reçoit un événement e-commerce et déclenche la génération de notifications selon les préférences utilisateur.',
  })
  @ApiBody({ type: ReceiveEventDto })
  @ApiCreatedResponse({
    description: 'Événement accepté et notifications générées',
  })
  @ApiBadRequestResponse({
    description: 'Payload invalide',
  })
  handleEvent(@Body() dto: ReceiveEventDto) {
    return this.handleCommerceEventUseCase.execute(dto);
  }
}