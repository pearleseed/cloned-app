import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { REQUIRE_PERMISSIONS_KEY } from "../decorators/require-permissions.decorator";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(
    private reflector: Reflector,
    private prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredPermission = this.reflector.getAllAndOverride<{
      resource: string;
      action: string;
    }>(REQUIRE_PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredPermission) {
      return true; // No specific permissions required
    }

    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user) throw new ForbiddenException();

    const projectId = request.headers["x-project-id"];

    const dbUser = await this.prisma.user.findUnique({ where: { id: user.sub } });
    if (dbUser?.globalRole === "SUPER_ADMIN") {
      return true;
    }

    if (!projectId) {
      throw new ForbiddenException("x-project-id header is required for this action");
    }

    const projectMember = await this.prisma.projectMember.findUnique({
      where: {
        userId_projectId: {
          userId: user.sub,
          projectId: projectId as string,
        },
      },
      include: {
        role: {
          include: {
            permissions: {
              include: { permission: true },
            },
          },
        },
      },
    });

    if (!projectMember) {
      throw new ForbiddenException("User is not a member of this project");
    }

    const hasPermission = projectMember.role.permissions.some(
      (rp: any) =>
        rp.permission.resource === requiredPermission.resource &&
        rp.permission.action === requiredPermission.action,
    );

    if (!hasPermission) {
      throw new ForbiddenException("Insufficient permissions");
    }

    return true;
  }
}
