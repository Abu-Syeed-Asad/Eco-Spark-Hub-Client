"use server";
import { http } from "@/lib/axios/axios_instance";
import { AuthResponse } from "@/types/auth.type";
import { LoginType } from "@/validation/auth/login.schema";

import jwt from "jsonwebtoken";
import { cookieUtils } from "@/lib/cookie/cookieUtils";
import {
  getDefaultDashboardRoute,
  isValidRedirectForRole,
  userRole,
} from "@/lib/auth/authUtils";

 export interface JwtPayload {
   userId: string;
   name: string;
   email: string;
   role: string;
   status: string;
   iat: number;
   exp: number;
 }
export type LoginActionResult =
  | { ok: true; redirectUrl: string }
  | { ok: false; message: string };

export const loginUser = async (
  loginPayload: LoginType,
  redirectPath?: string,
): Promise<LoginActionResult> => {
  try {
    const { data } = await http.httpPost<AuthResponse>(
      "/auth/login",
      loginPayload,
    );
    if (!data?.accessToken) {
      return { ok: false, message: "Invalid login response from server." };
    }

    if (!data.user.emailVerified) {
      return {
        ok: true,
        redirectUrl: `/auth/verify-email?email=${encodeURIComponent(data.user.email)}`,
      };
    }

    await cookieUtils.setCookie("access_token", data.accessToken);
    if (data.refreshToken) {
      await cookieUtils.setCookie("refresh_token", data.refreshToken, 60 * 60 * 24 * 7);
    }
    if (data.token) {
      await cookieUtils.setCookie("session_token", data.token, 60 * 60 * 24 * 7);
    }

    const secret = process.env.ACCESS_TOKEN_SECRET?.trim();
    let role = (data.user.role as userRole) || "USER";
    if (secret) {
      const tokenverify = jwt.verify(data.accessToken, secret) as JwtPayload;
      role = tokenverify.role as userRole;
    } else {
      const decoded = jwt.decode(data.accessToken) as JwtPayload | null;
      if (decoded?.role) role = decoded.role as userRole;
    }

    const target =
      redirectPath && isValidRedirectForRole(redirectPath, role)
        ? redirectPath
        : getDefaultDashboardRoute(role);

    return { ok: true, redirectUrl: target };
  } catch (error: unknown) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Unable to sign in. Please try again.";
    return { ok: false, message };
  }
};
