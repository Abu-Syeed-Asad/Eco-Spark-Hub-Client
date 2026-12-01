"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  getAdminWalletCashOuts,
  getCompanyAccount,
  getCompanyCommissions,
  getWalletSettings,
  processWalletCashOut,
  rejectWalletCashOut,
  updateWalletSettings,
  type CashOutRequest,
  type WalletSettings,
} from "@/service/wallet/wallet.service";

const currency = (value: string) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

const AdminCashOutRow = ({
  request,
  onProcess,
  onReject,
  isPending,
}: {
  request: CashOutRequest & { user: { id: string; name: string; email: string } };
  onProcess: (id: string) => void;
  onReject: (id: string, reason: string) => void;
  isPending: boolean;
}) => {
  const [reason, setReason] = useState("");
  return (
    <article className="space-y-3 rounded-xl border p-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div>
          <p className="font-semibold">{request.user.name} · {request.user.email}</p>
          <p className="text-sm text-gray-600">
            {request.payoutMethod} •••• {request.payoutAccountLast4} · {request.status}
          </p>
          {request.providerReference && (
            <p className="mt-1 text-xs text-gray-600">bKash TrxID: {request.providerReference}</p>
          )}
          {request.failureReason && (
            <p className="mt-1 text-sm text-gray-700">Reason: {request.failureReason}</p>
          )}
        </div>
        <div className="text-right text-sm">
          <p>Gross: <strong>{currency(request.grossAmount)}</strong></p>
          <p>Net payout: {currency(request.netPayoutAmount)}</p>
          <p>Potential commission: {currency(request.commissionAmount)}</p>
        </div>
      </div>
      {request.status === "PENDING" && (
        <div className="flex flex-col gap-2 sm:flex-row">
          {request.payoutMethod === "BKASH" && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => onProcess(request.id)}
              className="rounded-lg bg-pink-600 px-4 py-2 text-sm font-semibold text-white hover:bg-pink-700 disabled:opacity-50"
            >
              Process bKash payout
            </button>
          )}
          <input
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            minLength={3}
            maxLength={500}
            placeholder="Reason for rejecting this request"
            aria-label={`Rejection reason for cash-out ${request.id}`}
            className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm"
          />
          <button
            type="button"
            disabled={isPending || reason.trim().length < 3}
            onClick={() => onReject(request.id, reason.trim())}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-700 disabled:opacity-50"
          >
            Reject and refund
          </button>
        </div>
      )}
    </article>
  );
};

const AdminWalletPage = () => {
  const queryClient = useQueryClient();
  const settingsQuery = useQuery({ queryKey: ["admin-wallet-settings"], queryFn: getWalletSettings });
  const companyAccountQuery = useQuery({
    queryKey: ["admin-company-account"],
    queryFn: getCompanyAccount,
  });
  const [cashOutPage, setCashOutPage] = useState(1);
  const [commissionPage, setCommissionPage] = useState(1);
  const cashOutsQuery = useQuery({
    queryKey: ["admin-wallet-cashouts", cashOutPage],
    queryFn: () => getAdminWalletCashOuts(cashOutPage),
  });
  const commissionsQuery = useQuery({
    queryKey: ["admin-wallet-commissions", commissionPage],
    queryFn: () => getCompanyCommissions(commissionPage),
  });
  const [editedSettings, setSettings] = useState<WalletSettings | null>(null);
  const settings: WalletSettings = editedSettings ?? settingsQuery.data ?? {
    commissionRatePercent: 5,
    minimumCashOutBdt: "100.00",
    maximumCashOutBdt: "1000000.00",
    paidPostFeeBdt: "10.00",
  };

  const updateSettingsMutation = useMutation({
    mutationFn: updateWalletSettings,
    onSuccess: async (updated) => {
      setSettings(updated);
      toast.success("Wallet settings updated.");
      await queryClient.invalidateQueries({ queryKey: ["admin-wallet-settings"] });
    },
    onError: (error) => toast.error(error.message || "Unable to update settings."),
  });

  const processMutation = useMutation({
    mutationFn: (id: string) => processWalletCashOut(id),
    onSuccess: async () => {
      toast.success("bKash payout processed.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-wallet-cashouts"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-wallet-commissions"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-company-account"] }),
      ]);
    },
    onError: (error) => toast.error(error.message || "Unable to process bKash payout."),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => rejectWalletCashOut(id, reason),
    onSuccess: async () => {
      toast.success("Cash-out rejected and reserved funds refunded.");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-wallet-cashouts"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-wallet-commissions"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-company-account"] }),
      ]);
    },
    onError: (error) => toast.error(error.message || "Unable to reject cash-out."),
  });

  const saveSettings = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    updateSettingsMutation.mutate(settings);
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <header className="rounded-2xl border bg-white p-6 shadow-sm">
        <h1 className="text-2xl font-bold">Wallet and cash-outs</h1>
        <p className="mt-1 text-sm text-gray-600">
          Review masked payout destinations, refund rejected requests, and configure wallet fees.
        </p>
      </header>

      <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        bKash payouts require valid <code>BKASH_*</code> credentials on the server. Pending requests can be processed via bKash or rejected with a reason (which refunds the user and reverses the provisional commission).
      </div>

      <section className="rounded-2xl border border-emerald-100 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Company commission account</h2>
        <p className="mt-1 text-sm text-gray-500">
          Internal BDT balance. Cash-out commissions are credited when requested and automatically reversed if canceled or rejected. This is not a live bank or bKash balance.
        </p>
        {companyAccountQuery.isLoading ? (
          <p className="mt-4 text-3xl font-bold text-emerald-800">Loading…</p>
        ) : companyAccountQuery.isError || !companyAccountQuery.data ? (
          <p role="alert" className="mt-4 text-sm text-red-700">
            Unable to load company account balance. Check that the company-account migration has been applied.
          </p>
        ) : (
          <>
            <p className="mt-4 text-sm text-gray-500">Company commission balance (includes pending requests)</p>
            <p className="text-3xl font-bold text-emerald-800">
              {currency(companyAccountQuery.data.account.balance)}
            </p>
            <div className="mt-5 space-y-2">
              <h3 className="text-sm font-semibold text-gray-700">Recent company-account activity</h3>
              {companyAccountQuery.data.transactions.data.length === 0 ? (
                <p className="text-sm text-gray-500">No company-account activity yet.</p>
              ) : (
                companyAccountQuery.data.transactions.data.slice(0, 5).map((entry) => (
                  <div key={entry.id} className="flex flex-wrap justify-between gap-2 border-t py-2 text-sm">
                    <span>
                      {entry.cashOutRequest.user.name} · {entry.cashOutRequest.user.email}
                      <span className="ml-2 text-gray-500">
                        {new Date(entry.createdAt).toLocaleString()}
                      </span>
                    </span>
                    <span className={`font-semibold ${entry.transactionType === "COMMISSION_REVERSAL" ? "text-red-700" : "text-emerald-700"}`}>
                      {entry.transactionType === "COMMISSION_REVERSAL" ? "−" : "+"}
                      {currency(entry.amount)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </>
        )}
      </section>

      <form onSubmit={saveSettings} className="grid gap-4 rounded-2xl border bg-white p-5 shadow-sm md:grid-cols-2 xl:grid-cols-4">
        <h2 className="text-lg font-semibold md:col-span-2 xl:col-span-4">Wallet settings</h2>
        <label className="text-sm font-medium">
          Cash-out commission (%)
          <input
            type="number"
            min="0"
            max="100"
            step="0.01"
            required
            value={settings.commissionRatePercent}
            onChange={(event) => setSettings({ ...settings, commissionRatePercent: Number(event.target.value) })}
            className="mt-1 w-full rounded-lg border px-3 py-2"
          />
        </label>
        {([
          ["minimumCashOutBdt", "Minimum cash-out (BDT)"],
          ["maximumCashOutBdt", "Maximum cash-out (BDT)"],
          ["paidPostFeeBdt", "Paid-post publishing fee (BDT)"],
        ] as const).map(([key, label]) => (
          <label key={key} className="text-sm font-medium">
            {label}
            <input
              type="number"
              min="0"
              step="0.01"
              required
              value={settings[key]}
              onChange={(event) => setSettings({ ...settings, [key]: event.target.value })}
              className="mt-1 w-full rounded-lg border px-3 py-2"
            />
          </label>
        ))}
        <div className="md:col-span-2 xl:col-span-4">
          <button
            disabled={updateSettingsMutation.isPending || settingsQuery.isLoading}
            className="rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {updateSettingsMutation.isPending ? "Saving…" : "Save settings"}
          </button>
        </div>
        {settingsQuery.isError && (
          <p role="alert" className="text-sm text-red-700 md:col-span-2 xl:col-span-4">
            Unable to load current wallet settings.
          </p>
        )}
      </form>

      <section className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Cash-out queue</h2>
        {cashOutsQuery.isLoading && <p className="text-sm text-gray-500">Loading requests…</p>}
        {cashOutsQuery.isError && <p role="alert" className="text-sm text-red-700">Unable to load the cash-out queue.</p>}
        {cashOutsQuery.data?.data.length === 0 && <p className="text-sm text-gray-500">No cash-out requests.</p>}
        {cashOutsQuery.data?.data.map((request) => (
          <AdminCashOutRow
            key={request.id}
            request={request}
            isPending={rejectMutation.isPending || processMutation.isPending}
            onProcess={(id) => processMutation.mutate(id)}
            onReject={(id, reason) => rejectMutation.mutate({ id, reason })}
          />
        ))}
        {cashOutsQuery.data && cashOutsQuery.data.meta.totalPages > 1 && (
          <div className="flex items-center justify-between">
            <button type="button" disabled={cashOutPage <= 1} onClick={() => setCashOutPage((page) => page - 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Previous</button>
            <span className="text-sm text-gray-500">Page {cashOutsQuery.data.meta.page} of {cashOutsQuery.data.meta.totalPages}</span>
            <button type="button" disabled={cashOutPage >= cashOutsQuery.data.meta.totalPages} onClick={() => setCashOutPage((page) => page + 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Next</button>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold">Recognized company commissions</h2>
        <p className="text-sm text-gray-500">Commissions appear only after a cash-out is confirmed successful.</p>
        {commissionsQuery.isLoading && <p className="text-sm text-gray-500">Loading commissions…</p>}
        {commissionsQuery.isError && <p role="alert" className="text-sm text-red-700">Unable to load commission records.</p>}
        {commissionsQuery.data?.data.length === 0 && <p className="text-sm text-gray-500">No successful cash-outs have generated commission.</p>}
        {commissionsQuery.data?.data.map((commission) => (
          <div key={commission.id} className="flex flex-wrap justify-between gap-3 border-b pb-3 text-sm last:border-0">
            <span>{commission.cashOutRequest.user.name} · {commission.cashOutRequest.user.email}</span>
            <span>Gross {currency(commission.grossAmount)} · Commission {currency(commission.commissionAmount)}</span>
          </div>
        ))}
        {commissionsQuery.data && commissionsQuery.data.meta.totalPages > 1 && (
          <div className="flex items-center justify-between">
            <button type="button" disabled={commissionPage <= 1} onClick={() => setCommissionPage((page) => page - 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Previous</button>
            <span className="text-sm text-gray-500">Page {commissionsQuery.data.meta.page} of {commissionsQuery.data.meta.totalPages}</span>
            <button type="button" disabled={commissionPage >= commissionsQuery.data.meta.totalPages} onClick={() => setCommissionPage((page) => page + 1)} className="rounded-md border px-3 py-2 text-sm disabled:opacity-40">Next</button>
          </div>
        )}
      </section>
    </div>
  );
};

export default AdminWalletPage;
