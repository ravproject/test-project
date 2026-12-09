import { IsArray, IsInt, IsOptional, IsString, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class OpnameItemInputDto {
  @IsString()
  variantId: string;

  @IsInt()
  @Min(0)
  physicalStock: number;

  @IsString()
  @IsOptional()
  notes?: string;
}

export class CreateStockOpnameDto {
  @IsArray()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => OpnameItemInputDto)
  items?: OpnameItemInputDto[];
}

export class UpdateOpnameItemsDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OpnameItemInputDto)
  items: OpnameItemInputDto[];
}
