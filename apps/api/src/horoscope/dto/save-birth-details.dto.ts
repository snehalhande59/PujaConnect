import { IsString, IsNotEmpty, IsOptional, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SaveBirthDetailsDto {
  @ApiProperty({ example: '1995-09-25' })
  @IsString()
  @IsNotEmpty()
  birthDate: string;

  @ApiProperty({ example: '07:15' })
  @IsString()
  @IsNotEmpty()
  birthTime: string;

  @ApiProperty({ example: 'Pune' })
  @IsString()
  @IsNotEmpty()
  birthPlace: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  birthLatitude?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  birthLongitude?: number;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  birthTimezone?: string;

  @ApiPropertyOptional({ example: 'Male' })
  @IsOptional()
  @IsString()
  gender?: string;

  @ApiPropertyOptional({ example: 'Jay Kulkarni' })
  @IsOptional()
  @IsString()
  fullName?: string;
}
