import { NextResponse } from "next/server";
import { POST as createTransaction } from "../transactions/route";

export async function POST(req: Request) {
  const body = await req.json();
  const txnPayload = body?.transaction;
  if (!txnPayload) {
    return NextResponse.json({ error: "Payload sinkronisasi kosong." }, { status: 400 });
  }
  const forwarded = new Request(req.url, {
    method: "POST",
    headers: req.headers,
    body: JSON.stringify(txnPayload),
  });
  return createTransaction(forwarded);
}
