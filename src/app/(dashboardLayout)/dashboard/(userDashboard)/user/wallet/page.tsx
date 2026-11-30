"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowUpFromLine,
  CreditCard,
  Landmark,
  Smartphone,
  Wallet,
  X,
} from "lucide-react";
import {
  cancelWalletCashOut,
  createWalletCashIn,
  createWalletCashOut,
  getWallet,
  getWalletCashIns,
  getWalletCashOuts,
  getWalletTransactions,
} from "@/service/wallet/wallet.service";

const currency = (value: string | undefined) =>
  new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency: "BDT",
    maximumFractionDigits: 2,
  }).format(Number(value ?? 0));

type ActiveModal = null | "CASH_IN" | "CASH_OUT";
type ChannelChoice = null | "CARD" | "MOBILE_BANKING";

const MOBILE_OPERATORS = [
  {
    id: "BKASH",
    name: "bKash",
    badge: "bg-pink-100 text-pink-700 border-pink-200",
    activeRing: "border-pink-500 bg-pink-50/70 ring-2 ring-pink-200",
  },
  {
    id: "NAGAD",
    name: "Nagad",
    badge: "bg-orange-100 text-orange-700 border-orange-200",
    activeRing: "border-orange-500 bg-orange-50/70 ring-2 ring-orange-200",
  },
  {
    id: "ROCKET",
    name: "Rocket",
    badge: "bg-purple-100 text-purple-700 border-purple-200",
    activeRing: "border-purple-500 bg-purple-50/70 ring-2 ring-purple-200",
  },
] as const;

const WalletPage = () => {
  const queryClient = useQueryClient();
  const [activeModal, setActiveModal] = useState<ActiveModal>(null);
  const [cashInChannel, setCashInChannel] = useState<ChannelChoice>(null);
  const [cashOutChannel, setCashOutChannel] = useState<ChannelChoice>(null);

  const [cashInAmount, setCashInAmount] = useState("");
  const [cashOutAmount, setCashOutAmount] = useState("");
  const [payoutMethod, setPayoutMethod] = useState("BKASH");
  const [payoutAccount, setPayoutAccount] = useState("");
  const [cancelReasons, setCancelReasons] = useState<Record<string, string>>({});
  const [transactionPage, setTransactionPage] = useState(1);

  const wallet = useQuery({ queryKey: ["wallet"], queryFn: getWallet });
  const transactions = useQuery({
    queryKey: ["wallet-transactions", transactionPage],
    queryFn: () => getWalletTransactions(transactionPage),
  });
  const cashIns = useQuery({ queryKey: ["wallet-cash-ins"], queryFn: getWalletCashIns });
  const cashOuts = useQuery({ queryKey: ["wallet-cash-outs"], queryFn: getWalletCashOuts });

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get("cashIn");
    if (statusParam === "success") {
      toast.success("Wallet top-up completed.");
    } else if (statusParam === "cancelled") {
      toast.info("Wallet top-up was canceled.");
    } else if (statusParam === "failed") {
      toast.error("Wallet top-up failed or could not be verified.");
    }
  }, []);

  const refreshWallet = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["wallet"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet-transactions"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet-cash-ins"] }),
      queryClient.invalidateQueries({ queryKey: ["wallet-cash-outs"] }),
    ]);
  };

  const closeModal = () => {
    setActiveModal(null);
    setCashInChannel(null);
    setCashOutChannel(null);
  };

  const openCashIn = () => {
    setCashInChannel(null);
    setActiveModal("CASH_IN");
  };

  const openCashOut = () => {
    setCashOutChannel(null);
    setActiveModal("CASH_OUT");
  };

  const cashIn = useMutation({
    mutationFn: createWalletCashIn,
    onSuccess: (result) => {
      if (!result.checkoutUrl) {
        toast.error("The payment checkout could not be created.");
        return;
      }
      window.location.assign(result.checkoutUrl);
    },
    onError: (error) => toast.error(error.message || "Unable to start wallet top-up."),
  });

  const cashOut = useMutation({
    mutationFn: createWalletCashOut,
    onSuccess: async () => {
      toast.success(
        "Cash-out request saved. Its commission is provisionally added to the company account until the request is completed or canceled.",
      );
      setCashOutAmount("");
      setPayoutAccount("");
      closeModal();
      await refreshWallet();
    },
    onError: (error) => toast.error(error.message || "Unable to create cash-out request."),
  });

  const cancel = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      cancelWalletCashOut(id, reason),
    onSuccess: async () => {
      toast.success("Cash-out canceled, funds and provisional commission returned.");
      await refreshWallet();
    },
    onError: (error) => toast.error(error.message || "Unable to cancel the request."),
  });

  const submitCashIn = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cashInChannel) return;
    cashIn.mutate({
      amountBdt: cashInAmount,
      idempotencyKey: crypto.randomUUID(),
      channel: cashInChannel,
    });
  };

  const submitCashOut = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const method = cashOutChannel === "CARD" ? "BANK_TRANSFER" : payoutMethod;
    const trimmedAccount = payoutAccount.trim();
    if (["BKASH", "NAGAD", "ROCKET"].includes(method)) {
      const compact = trimmedAccount.replace(/[\s-]+/g, "");
      const localNumber = compact.startsWith("+88")
        ? compact.slice(3)
        : compact.startsWith("88") && compact.length === 13
          ? compact.slice(2)
          : compact;
      if (!/^01[3-9]\d{8}$/.test(localNumber)) {
        toast.error(`Enter a valid 11-digit Bangladeshi ${method} number (e.g. 01712345678).`);
        return;
      }
    }
    cashOut.mutate({
      amountBdt: cashOutAmount,
      idempotencyKey: crypto.randomUUID(),
      payoutMethod: method,
      payoutAccount: trimmedAccount,
    });
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <header className="rounded-2xl border bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Wallet className="size-7 text-emerald-700" aria-hidden="true" />
            <div>
              <h1 className="text-2xl font-bold">My wallet</h1>
              <p className="text-sm text-gray-500">Wallet amounts are shown in Bangladeshi Taka.</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={openCashIn}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
            >
              <ArrowDownToLine className="size-4" /> Cash In
            </button>
            <button
              type="button"
              onClick={openCashOut}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-700 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50"
            >
              <ArrowUpFromLine className="size-4" /> Cash Out
            </button>
          </div>
        </div>

        <p className="mt-5 text-sm text-gray-500">Available balance</p>
        <p className="text-4xl font-bold text-emerald-800">
          {wallet.isLoading ? "Loading…" : currency(wallet.data?.availableBalance)}
        </p>
        <p className="mt-1 text-sm text-gray-500">
          Reserved for pending cash-outs: {currency(wallet.data?.reservedBalance)}
        </p>
      </header>

      {wallet.isError && (
        <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          Unable to load your wallet balance.
        </p>
      )}

      {activeModal === "CASH_IN" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cash In"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                {cashInChannel && (
                  <button
                    type="button"
                    onClick={() => setCashInChannel(null)}
                    aria-label="Back to payment methods"
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                )}
                <h2 className="text-lg font-semibold">Cash In (Add Funds)</h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X className="size-5" />
              </button>
            </div>

            {!cashInChannel ? (
              <div className="mt-5 space-y-3">
                <p className="text-sm text-gray-600">Select how you want to add funds to your wallet:</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => setCashInChannel("CARD")}
                    className="flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition hover:border-emerald-500 hover:bg-emerald-50/40"
                  >
                    <CreditCard className="size-6 text-emerald-700" />
                    <div>
                      <p className="font-semibold">Card (Stripe)</p>
                      <p className="text-xs text-gray-500">Pay securely with Visa or Mastercard via Stripe.</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => setCashInChannel("MOBILE_BANKING")}
                    className="flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition hover:border-pink-500 hover:bg-pink-50/40"
                  >
                    <Smartphone className="size-6 text-pink-600" />
                    <div>
                      <p className="font-semibold">Mobile Banking</p>
                      <p className="text-xs text-gray-500">
                        Pay via bKash, Nagad, Rocket &amp; more (AamarPay Sandbox).
                      </p>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitCashIn} className="mt-5 space-y-4">
                {cashInChannel === "MOBILE_BANKING" ? (
                  <div className="rounded-xl border border-pink-100 bg-pink-50/60 p-3 text-xs text-pink-950">
                    <p className="font-semibold">Sandbox Mobile Banking Operators</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {MOBILE_OPERATORS.map((op) => (
                        <span
                          key={op.id}
                          className={`rounded-full border px-2.5 py-0.5 font-medium ${op.badge}`}
                        >
                          {op.name}
                        </span>
                      ))}
                      <span className="rounded-full border border-blue-200 bg-blue-100 px-2.5 py-0.5 font-medium text-blue-700">
                        Upay
                      </span>
                    </div>
                    <p className="mt-2 text-gray-600">
                      You will be redirected to the AamarPay Sandbox where you can choose bKash, Nagad, or Rocket.
                    </p>
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">
                    You will be redirected to Stripe Checkout to pay by card. Your wallet is credited after webhook confirmation.
                  </p>
                )}

                <label className="block text-sm font-medium">
                  Amount (BDT)
                  <input
                    required
                    min="1"
                    step="0.01"
                    type="number"
                    value={cashInAmount}
                    onChange={(event) => setCashInAmount(event.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    placeholder="500.00"
                  />
                </label>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={cashIn.isPending}
                    className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {cashIn.isPending
                      ? "Redirecting…"
                      : cashInChannel === "CARD"
                        ? "Continue to Stripe"
                        : "Continue to Mobile Banking"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {activeModal === "CASH_OUT" && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Cash Out"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b pb-3">
              <div className="flex items-center gap-2">
                {cashOutChannel && (
                  <button
                    type="button"
                    onClick={() => setCashOutChannel(null)}
                    aria-label="Back to cash-out methods"
                    className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
                  >
                    <ArrowLeft className="size-4" />
                  </button>
                )}
                <h2 className="text-lg font-semibold">Cash Out (Withdraw)</h2>
              </div>
              <button
                type="button"
                onClick={closeModal}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X className="size-5" />
              </button>
            </div>

            {!cashOutChannel ? (
              <div className="mt-5 space-y-3">
                <p className="text-sm text-gray-600">Select how you want to withdraw funds:</p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPayoutMethod("BANK_TRANSFER");
                      setCashOutChannel("CARD");
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition hover:border-emerald-500 hover:bg-emerald-50/40"
                  >
                    <Landmark className="size-6 text-emerald-700" />
                    <div>
                      <p className="font-semibold">Card / Bank</p>
                      <p className="text-xs text-gray-500">Withdraw to your bank account or card.</p>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPayoutMethod("BKASH");
                      setCashOutChannel("MOBILE_BANKING");
                    }}
                    className="flex flex-col items-start gap-2 rounded-xl border p-4 text-left transition hover:border-pink-500 hover:bg-pink-50/40"
                  >
                    <Smartphone className="size-6 text-pink-600" />
                    <div>
                      <p className="font-semibold">Mobile Banking</p>
                      <p className="text-xs text-gray-500">Choose bKash, Nagad, or Rocket wallet.</p>
                    </div>
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={submitCashOut} className="mt-5 space-y-4">
                {cashOutChannel === "MOBILE_BANKING" && (
                  <div>
                    <p className="mb-2 text-sm font-medium">Select mobile banking operator</p>
                    <div className="grid grid-cols-3 gap-2">
                      {MOBILE_OPERATORS.map((op) => {
                        const selected = payoutMethod === op.id;
                        return (
                          <button
                            key={op.id}
                            type="button"
                            onClick={() => setPayoutMethod(op.id)}
                            className={`rounded-xl border px-3 py-2.5 text-center text-sm font-semibold transition ${
                              selected ? op.activeRing : "border-gray-200 hover:bg-gray-50"
                            }`}
                          >
                            {op.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <label className="block text-sm font-medium">
                  Amount (BDT)
                  <input
                    required
                    min="1"
                    step="0.01"
                    type="number"
                    value={cashOutAmount}
                    onChange={(event) => setCashOutAmount(event.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    placeholder="1000.00"
                  />
                </label>

                <label className="block text-sm font-medium">
                  {cashOutChannel === "CARD"
                    ? "Bank / Card account number"
                    : `${MOBILE_OPERATORS.find((o) => o.id === payoutMethod)?.name ?? "Mobile"} wallet number`}
                  <input
                    required
                    minLength={5}
                    maxLength={120}
                    autoComplete="off"
                    value={payoutAccount}
                    onChange={(event) => setPayoutAccount(event.target.value)}
                    className="mt-1 w-full rounded-lg border px-3 py-2"
                    placeholder={cashOutChannel === "CARD" ? "Bank or card account number" : "01712345678"}
                  />
                </label>

                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
                  Submitting reserves the gross amount until processed or canceled while pending.
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border px-4 py-2 text-sm font-medium text-gray-700"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={cashOut.isPending}
                    className="rounded-lg bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {cashOut.isPending ? "Submitting…" : "Request cash-out"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <section className="rounded-2xl border bg-white p-5 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold">Cash-out requests</h2>
        <div className="space-y-3">
          {cashOuts.isLoading && <p className="text-sm text-gray-500">Loading requests…</p>}
          {cashOuts.isError && <p role="alert" className="text-sm text-red-700">Unable to load cash-out requests.</p>}
          {cashOuts.data?.length === 0 && <p className="text-sm text-gray-500">No cash-out requests yet.</p>}
          {cashOuts.data?.map((request) => (
            <article key={request.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4">
              <div>
                <p className="font-semibold">{currency(request.grossAmount)} · {request.payoutMethod} •••• {request.payoutAccountLast4}</p>
                <p className="text-sm text-gray-600">
                  Net payout: {currency(request.netPayoutAmount)} · Commission: {currency(request.commissionAmount)} · {request.status}
                </p>
                {request.failureReason && <p className="text-sm text-red-700">{request.failureReason}</p>}
              </div>
              {request.status === "PENDING" && (
                <div className="flex w-full flex-col gap-2 sm:flex-row">
                  <input
                    value={cancelReasons[request.id] ?? ""}
                    onChange={(event) =>
                      setCancelReasons((reasons) => ({
                        ...reasons,
                        [request.id]: event.target.value,
                      }))
                    }
                    minLength={3}
                    maxLength={500}
                    required
                    aria-label={`Reason for canceling cash-out ${request.id}`}
                    placeholder="Why are you canceling this request?"
                    className="min-w-0 flex-1 rounded-md border px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      cancel.mutate({
                        id: request.id,
                        reason: (cancelReasons[request.id] ?? "").trim(),
                      })
                    }
                    disabled={cancel.isPending || (cancelReasons[request.id] ?? "").trim().length < 3}
                    className="rounded-md border px-3 py-2 text-sm font-medium text-red-700 disabled:opacity-50"
                  >
                    Cancel and refund
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      <section className="grid gap-5 xl:grid-cols-2">
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Wallet ledger</h2>
          <div className="space-y-3">
            {transactions.isLoading && <p className="text-sm text-gray-500">Loading transactions…</p>}
            {transactions.isError && <p role="alert" className="text-sm text-red-700">Unable to load transactions.</p>}
            {transactions.data?.data.length === 0 && <p className="text-sm text-gray-500">No transactions yet.</p>}
            {transactions.data?.data.map((transaction) => (
              <div key={transaction.id} className="flex justify-between gap-3 border-b pb-3 text-sm last:border-0">
                <div>
                  <p className="font-medium">{transaction.description}</p>
                  <p className="text-gray-500">{new Date(transaction.createdAt).toLocaleString()} · {transaction.status}</p>
                </div>
                <span className="shrink-0 font-semibold">
                  {["CASH_OUT", "POST_FEE"].includes(transaction.type) ? "−" : "+"}
                  {currency(transaction.amount)}
                </span>
              </div>
            ))}
          </div>
          {transactions.data && transactions.data.meta.totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <button
                type="button"
                disabled={transactionPage <= 1}
                onClick={() => setTransactionPage((page) => page - 1)}
                className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
              >
                Previous
              </button>
              <span className="text-sm text-gray-500">
                Page {transactions.data.meta.page} of {transactions.data.meta.totalPages}
              </span>
              <button
                type="button"
                disabled={transactionPage >= transactions.data.meta.totalPages}
                onClick={() => setTransactionPage((page) => page + 1)}
                className="rounded-md border px-3 py-2 text-sm disabled:opacity-40"
              >
                Next
              </button>
            </div>
          )}
        </div>
        <div className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold">Cash-in history</h2>
          <div className="space-y-3">
            {cashIns.isLoading && <p className="text-sm text-gray-500">Loading top-ups…</p>}
            {cashIns.isError && <p role="alert" className="text-sm text-red-700">Unable to load top-ups.</p>}
            {cashIns.data?.length === 0 && <p className="text-sm text-gray-500">No top-ups yet.</p>}
            {cashIns.data?.map((item) => (
              <div key={item.id} className="flex justify-between gap-3 border-b pb-3 text-sm last:border-0">
                <span>{new Date(item.createdAt).toLocaleString()} · {item.status}</span>
                <span className="font-semibold">{currency(item.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
};

export default WalletPage;
