"use client";

import { useQuery } from "@tanstack/react-query";

import { getDashboardAllpost } from "@/service/dashboard/allPost";

import DashboardCharts, {
  DashboardStatsCards,
  type UserDashboardResponse,
} from "./DashboardCharts";
import Link from "next/link";
import { Wallet } from "lucide-react";
import { getWallet } from "@/service/wallet/wallet.service";

const UserDashBoardContent = () => {
  const { data } = useQuery<UserDashboardResponse>({
    queryKey: ["dasboard-data"],
    queryFn: () => getDashboardAllpost<UserDashboardResponse>(),
  });
  const { data: wallet } = useQuery({
    queryKey: ["wallet"],
    queryFn: getWallet,
  });

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <Link
        href="/dashboard/user/wallet"
        className="flex items-center justify-between gap-4 rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm transition hover:border-emerald-300"
      >
        <div className="flex items-center gap-3">
          <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Wallet className="size-5" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm text-gray-500">Wallet balance</p>
            <p className="text-xl font-bold text-gray-900">
              {wallet
                ? new Intl.NumberFormat("en-BD", {
                    style: "currency",
                    currency: "BDT",
                    maximumFractionDigits: 2,
                  }).format(Number(wallet.availableBalance))
                : "Loading…"}
            </p>
          </div>
        </div>
        <span className="text-sm font-semibold text-emerald-700">Manage wallet →</span>
      </Link>
      <DashboardStatsCards data={data} role="user" />
      <DashboardCharts data={data} role="user" />
    </div>
  );
};

export default UserDashBoardContent;
