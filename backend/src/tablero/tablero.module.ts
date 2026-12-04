import { Controller, Get, Module, Query } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsIn, IsOptional } from 'class-validator';
import { EnviosModule } from '../envios/envios.module';
import { TableroService } from './tablero.service';

class PeriodoDto {
  @IsOptional()
  @Type(() => Number)
  @IsIn([7, 30, 90])
  dias?: number;
}

@Controller('tablero')
class TableroController {
  constructor(private readonly servicio: TableroService) {}

  @Get()
  cifras(@Query() { dias = 30 }: PeriodoDto) {
    return this.servicio.cifras(dias);
  }
}

@Module({
  imports: [EnviosModule],
  controllers: [TableroController],
  providers: [TableroService],
})
export class TableroModule {}
