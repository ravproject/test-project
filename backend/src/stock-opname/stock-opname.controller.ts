import { Body, Controller, Delete, Get, Param, Post, Put, Req, UseGuards } from '@nestjs/common';
import { StockOpnameService } from './stock-opname.service';
import { CreateStockOpnameDto, UpdateOpnameItemsDto, UpdateStockOpnameDto } from './dto/stock-opname.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@Controller('api/stock-opnames')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN', 'STAFF')
export class StockOpnameController {
  constructor(private readonly stockOpnameService: StockOpnameService) {}

  @Get()
  findAll() {
    return this.stockOpnameService.findAll();
  }

  @Post()
  create(@Body() dto: CreateStockOpnameDto) {
    return this.stockOpnameService.create(dto);
  }

  @Put(':id')
  update(@Param('id') id: string, @Body() dto: UpdateStockOpnameDto) {
    return this.stockOpnameService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.stockOpnameService.remove(id);
  }

  @Put(':id/items')
  updateItems(@Param('id') id: string, @Body() dto: UpdateOpnameItemsDto) {
    return this.stockOpnameService.updateItems(id, dto);
  }

  @Post(':id/finalize')
  finalize(@Param('id') id: string, @Req() req: any) {
    return this.stockOpnameService.finalize(id, req.user?.sub);
  }
}
