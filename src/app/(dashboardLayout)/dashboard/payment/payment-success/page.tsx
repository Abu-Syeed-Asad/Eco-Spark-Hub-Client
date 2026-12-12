import Link from "next/link";
import { CheckCircle2 } from "lucide-react";

const PaymentSuccessPage = () => {
  return (
    <div className="flex min-h-[60vh] items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border bg-white p-8 text-center shadow-sm">
        <CheckCircle2 className="mx-auto size-12 text-emerald-600" aria-hidden="true" />
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Payment Successful</h1>
        <p className="mt-2 text-sm text-slate-600">
          Your Stripe checkout is complete. Your payment status updates automatically once Stripe webhook confirmation arrives.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            href="/dashboard/user/payment"
            className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800"
          >
            View Payments
          </Link>
          <Link
            href="/blog"
            className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Browse Posts
          </Link>
        </div>
      </div>
    </div>
  );
};

export default PaymentSuccessPage;
