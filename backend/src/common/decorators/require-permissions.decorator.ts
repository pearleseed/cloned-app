import { SetMetadata } from "@nestjs/common";

export const REQUIRE_PERMISSIONS_KEY = "requirePermissions";
export const RequirePermissions = (resource: string, action: string) =>
  SetMetadata(REQUIRE_PERMISSIONS_KEY, { resource, action });
