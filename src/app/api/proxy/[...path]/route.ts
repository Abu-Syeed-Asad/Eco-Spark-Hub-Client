import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { getApiBaseUrl } from "@/lib/axios/axios_instance";

async function proxyRequest(
  req: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const baseUrl = getApiBaseUrl();
  if (!baseUrl) {
    return NextResponse.json(
      { success: false, message: "Backend API URL is not configured." },
      { status: 500 },
    );
  }

  const targetUrl = `${baseUrl}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`;
  const cookieStore = await cookies();
  const accessToken = cookieStore.get("access_token")?.value;
  const sessionToken = cookieStore.get("session_token")?.value;
  const cookieHeader = [
    accessToken ? `access_token=${accessToken}` : null,
    sessionToken ? `session_token=${sessionToken}` : null,
  ]
    .filter(Boolean)
    .join("; ");

  const headers = new Headers();
  const contentType = req.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  if (cookieHeader) headers.set("cookie", cookieHeader);

  const method = req.method.toUpperCase();
  const body =
    method === "GET" || method === "HEAD" ? undefined : await req.arrayBuffer();

  const upstream = await fetch(targetUrl, {
    method,
    headers,
    body,
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) responseHeaders.set("content-type", upstreamType);

  return new NextResponse(upstream.body, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
