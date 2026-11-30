"use client";

import { http, type ApiResponse } from "@/lib/axios/axios_instance";

export interface WalletBalance {
  id: string;
  availableBalance: string;
  availableBalancePoisha: string;
  reservedBalance: string;
  reservedBalancePoisha: string;
  currency: "BDT";
}

export interface WalletTransaction {
  id: string;
  type: string;
  amount: string;
  status: string;
  reference: string | null;
  description: string;
  createdAt: string;
}

export interface CashOutRequest {
  id: string;
  grossAmount: string;
  commissionRateBps: number;
  commissionAmount: string;
  netPayoutAmount: string;
  payoutMethod: string;
  payoutAccountLast4: string;
  status: string;
  providerReference?: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface CashInRequest {
  id: string;
  amount: string;
  status: string;
  createdAt: string;
}

export interface WalletSettings {
  commissionRatePercent: number;
  minimumCashOutBdt: string;
  maximumCashOutBdt: string;
  paidPostFeeBdt: string;
}

export interface CompanyCommission {
  id: string;
  grossAmount: string;
  commissionRateBps: number;
  commissionAmount: string;
  currency: string;
  status: string;
  createdAt: string;
  cashOutRequest: {
    id: string;
    userId: string;
    payoutMethod: string;
    status: string;
    user: { name: string; email: string };
  };
}

export interface CompanyAccount {
  account: {
    id: number;
    balance: string;
    balancePoisha: string;
    currency: string;
    updatedAt: string;
  };
  transactions: WalletPage<{
    id: string;
    cashOutRequestId: string;
    transactionType: "CASH_OUT_COMMISSION" | "COMMISSION_REVERSAL";
    amount: string;
    previousBalance: string;
    newBalance: string;
    description: string;
    createdAt: string;
    cashOutRequest: {
      id: string;
      user: { name: string; email: string };
    };
  }>;
}

export interface WalletPage<T> {
  data: T[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

const toWalletPage = <T>(response: ApiResponse<T[]>): WalletPage<T> => {
  if (!Array.isArray(response.data) || !response.meta) {
    throw new Error("Unexpected wallet pagination response.");
  }
  return { data: response.data, meta: response.meta };
};

export const getWallet = async () =>
  (await http.httpget<WalletBalance>("/wallet")).data;

export const getWalletTransactions = async (page = 1) => {
  const response = await http.httpget<WalletTransaction[]>("/wallet/transactions", {
    params: { page, limit: 20 },
  });
  return toWalletPage(response);
};

export const getWalletCashIns = async () =>
  (await http.httpget<CashInRequest[]>("/wallet/cash-ins")).data;

export const createWalletCashIn = async (payload: {
  amountBdt: string;
  idempotencyKey: string;
  channel?: "CARD" | "MOBILE_BANKING";
}) =>
  (await http.httpPost<{ checkoutUrl: string | null }>("/wallet/cash-in", payload)).data;

export const createWalletCashOut = async (payload: {
  amountBdt: string;
  idempotencyKey: string;
  payoutMethod: string;
  payoutAccount: string;
}) =>
  (await http.httpPost<CashOutRequest>("/wallet/cash-out", payload)).data;

export const getWalletCashOuts = async () =>
  (await http.httpget<CashOutRequest[]>("/wallet/cash-out")).data;

export const cancelWalletCashOut = async (id: string, cancellationReason: string) =>
  (await http.httpPost<{ id: string; status: string }>(
    `/wallet/cash-out/${id}/cancel`,
    { cancellationReason },
  )).data;

export const getAdminWalletCashOuts = async (page = 1) => {
  const response = await http.httpget<Array<CashOutRequest & {
    user: { id: string; name: string; email: string };
  }>>("/wallet/admin/cash-outs", { params: { page, limit: 20 } });
  return toWalletPage(response);
};

export const rejectWalletCashOut = async (id: string, failureReason: string) =>
  (await http.httpPost(`/wallet/admin/cash-outs/${id}/reject`, { failureReason })).data;

export const processWalletCashOut = async (id: string) =>
  (await http.httpPost(`/wallet/admin/cash-outs/${id}/process`)).data;

export const getWalletSettings = async () =>
  (await http.httpget<WalletSettings>("/wallet/admin/settings")).data;

export const updateWalletSettings = async (settings: WalletSettings) =>
  (await http.httpUpdate<WalletSettings>("/wallet/admin/settings", settings)).data;

export const getCompanyCommissions = async (page = 1) => {
  const response = await http.httpget<CompanyCommission[]>("/wallet/admin/commissions", {
    params: { page, limit: 20 },
  });
  return toWalletPage(response);
};

export const getCompanyAccount = async () =>
  (await http.httpget<CompanyAccount>("/wallet/admin/company-account")).data;
