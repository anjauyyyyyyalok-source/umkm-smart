import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { financeEntrySchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("finance:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") || "month"; // month | year | all
  const now = new Date();
  const startDate =
    period === "year"
      ? new Date(now.getFullYear(), 0, 1)
      : period === "all"
        ? new Date(2000, 0, 1)
        : new Date(now.getFullYear(), now.getMonth(), 1);

  const [txns, incomes, expenses, debts] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        businessId: ctx.businessId,
        status: { not: "VOIDED" },
        transactedAt: { gte: startDate },
      },
      select: { totalAmount: true, totalCost: true, grossProfit: true },
    }),
    prisma.income.findMany({
      where: { businessId: ctx.businessId, receivedAt: { gte: startDate } },
      orderBy: { receivedAt: "desc" },
    }),
    prisma.expense.findMany({
      where: { businessId: ctx.businessId, incurredAt: { gte: startDate } },
      orderBy: { incurredAt: "desc" },
    }),
    prisma.debt.findMany({
      where: { businessId: ctx.businessId, status: { not: "PAID" } },
      include: {
        customer: { select: { name: true } },
        supplier: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const omzet = txns.reduce((s, t) => s + Number(t.totalAmount), 0);
  const hpp = txns.reduce((s, t) => s + Number(t.totalCost), 0);
  const labaKotor = txns.reduce((s, t) => s + Number(t.grossProfit), 0);
  const pemasukanLain = incomes.reduce((s, i) => s + Number(i.amount), 0);
  const totalPengeluaran = expenses.reduce((s, e) => s + Number(e.amount), 0);
  const labaBersih = labaKotor + pemasukanLain - totalPengeluaran;
  const totalPiutang = debts
    .filter((d) => d.type === "RECEIVABLE")
    .reduce((s, d) => s + (Number(d.totalAmount) - Number(d.paidAmount)), 0);
  const totalUtang = debts
    .filter((d) => d.type === "PAYABLE")
    .reduce((s, d) => s + (Number(d.totalAmount) - Number(d.paidAmount)), 0);

  return NextResponse.json({
    summary: {
      omzet,
      hpp,
      labaKotor,
      pemasukanLain,
      totalPengeluaran,
      labaBersih,
      arusKasBersih: omzet + pemasukanLain - totalPengeluaran,
      totalPiutang,
      totalUtang,
    },
    incomes,
    expenses,
    debts,
  });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("finance:write");
  if (error) return error;

  const body = await req.json();
  const parsed = financeEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const d = parsed.data;
  const entryDate = d.date ? new Date(d.date) : new Date();

  if (d.kind === "INCOME") {
    const created = await prisma.income.create({
      data: {
        businessId: ctx.businessId,
        category: d.category,
        description: d.description,
        amount: d.amount,
        paymentMethod: d.paymentMethod,
        receivedAt: entryDate,
      },
    });
    return NextResponse.json({ data: created }, { status: 201 });
  }

  const created = await prisma.expense.create({
    data: {
      businessId: ctx.businessId,
      category: d.category,
      description: d.description,
      amount: d.amount,
      paymentMethod: d.paymentMethod,
      incurredAt: entryDate,
    },
  });
  return NextResponse.json({ data: created }, { status: 201 });
}
