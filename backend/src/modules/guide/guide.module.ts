import { Module } from "@nestjs/common";
import { GuideService } from "./guide.service";
import { GuideController } from "./guide.controller";

@Module({
  providers: [GuideService],
  controllers: [GuideController],
  exports: [GuideService],
})
export class GuideModule {}
