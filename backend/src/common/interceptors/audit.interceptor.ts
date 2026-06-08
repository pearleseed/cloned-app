import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from "@nestjs/common";
import { Observable } from "rxjs";
import { tap } from "rxjs/operators";
import { PrismaService } from "../../core/prisma/prisma.service";

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(private prisma: PrismaService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest();
    const { method, url, user, ip } = req;
    const userAgent = req.headers["user-agent"] || "";

    return next.handle().pipe(
      tap(() => {
        if (method !== "GET") {
          this.prisma.auditLog
            .create({
              data: {
                action: method,
                resource: url.split("?")[0],
                userId: user?.sub || null,
                ipAddress: ip,
                userAgent,
              },
            })
            .catch(console.error);
        }
      }),
    );
  }
}
