import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class PreviewPriceDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  pujaId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  panditProfileId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  pujaKitId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  includeSamagri?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  couponCode?: string;
}
