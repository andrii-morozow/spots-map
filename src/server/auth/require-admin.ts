import "server-only";

import { auth } from "@clerk/nextjs/server";
import { cache } from "react";

const getRequestAuth = cache(() => auth());

type AdminResult =
  | {
      ok: true;
      actor: { userId: string };
    }
  | {
      ok: false;
      status: 401 | 403;
      error: {
        code: "UNAUTHORIZED" | "FORBIDDEN";
        message: string;
      };
    };

export async function requireAdmin(
  context: "api" | "page" = "api",
): Promise<AdminResult> {
  const { userId, redirectToSignIn } = await getRequestAuth();

  if (!userId) {
    if (context === "page") return redirectToSignIn();

    return {
      ok: false,
      status: 401,
      error: {
        code: "UNAUTHORIZED",
        message: "Authentication required",
      },
    };
  }

  const adminUserId = process.env.ADMIN_USER_ID;

  if (!adminUserId || userId !== adminUserId) {
    return {
      ok: false,
      status: 403,
      error: {
        code: "FORBIDDEN",
        message: "Admin access required",
      },
    };
  }

  return {
    ok: true,
    actor: { userId },
  };
}
