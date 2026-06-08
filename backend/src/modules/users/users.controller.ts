import { Controller, Get, Req } from "@nestjs/common";
import { UsersService } from "./users.service";
import { CurrentUser } from "../../common/decorators/current-user.decorator";

@Controller("api/v1/users")
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get("me")
  async getProfile(@CurrentUser() user: any) {
    const profile = await this.usersService.findById(user.sub);
    if (profile) {
      const { passwordHash, ...result } = profile;
      return { data: result };
    }
    return { data: null };
  }
}
