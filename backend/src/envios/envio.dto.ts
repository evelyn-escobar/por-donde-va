import { Transform, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { ESTADOS, Estado, Motivo, MOTIVOS } from './estados';
import { CIUDADES } from './rutas';

export const recortar = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;
const soloDigitos = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.replace(/[\s-]/g, '') : value;

class PersonaDto {
  @Transform(recortar)
  @IsString()
  @IsNotEmpty({ message: 'Escribe el nombre' })
  @MaxLength(80)
  nombre: string;

  @Transform(soloDigitos)
  @Matches(/^\d{10}$/, { message: 'El celular debe tener 10 dígitos' })
  telefono: string;
}

class DestinatarioDto extends PersonaDto {
  @Transform(recortar)
  @IsString()
  @IsNotEmpty({ message: 'Escribe la dirección de entrega' })
  @MaxLength(120)
  direccion: string;
}

export class RecibirEnvioDto {
  @IsNotEmpty({ message: 'Faltan los datos del remitente' })
  @ValidateNested()
  @Type(() => PersonaDto)
  remitente: PersonaDto;

  @IsNotEmpty({ message: 'Faltan los datos del destinatario' })
  @ValidateNested()
  @Type(() => DestinatarioDto)
  destinatario: DestinatarioDto;

  @IsIn(Object.keys(CIUDADES), { message: 'Elige la ciudad de origen' })
  origen: string;

  @IsIn(Object.keys(CIUDADES), { message: 'Elige la ciudad de destino' })
  destino: string;

  @Transform(recortar)
  @IsString()
  @IsNotEmpty({ message: 'Escribe qué contiene el paquete' })
  @MaxLength(80)
  contenido: string;

  @IsNumber({}, { message: 'Escribe el peso en kilos' })
  @Min(0.1, { message: 'El peso mínimo es 0,1 kg' })
  @Max(50, { message: 'El peso máximo es 50 kg' })
  pesoKg: number;
}

export class RegistrarEventoDto {
  @IsIn(ESTADOS)
  estado: Estado;

  @IsOptional()
  @IsIn(MOTIVOS)
  motivo?: Motivo;

  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(140)
  nota?: string;
}

export class BuscarEnviosDto {
  @IsOptional()
  @Transform(recortar)
  @IsString()
  @MaxLength(80)
  q?: string;

  @IsOptional()
  @IsIn(ESTADOS)
  estado?: Estado;

  // "1": solo los que llevan dos días sin moverse
  @IsOptional()
  @IsIn(['1'])
  quietos?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  pagina?: number;
}
