"use client";

import type { Payment } from "@/lib/types";
import { CreditCard } from "lucide-react";

interface PaymentHistoryProps {
  payments: Payment[];
}

export function PaymentHistory({ payments }: PaymentHistoryProps) {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency: "NGN",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  const formatDate = (date: string) => {
    return new Date(date).toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  if (payments.length === 0) {
    return (
      <div className="text-center py-8 text-muted-foreground">
        <CreditCard className="h-10 w-10 mx-auto mb-3 opacity-50" />
        <p>No payments recorded yet</p>
      </div>
    );
  }

  return (
    <div className="space-y-3 max-h-80 overflow-y-auto">
      {payments.map((payment) => (
        <div
          key={payment.id}
          className="flex items-center gap-4 p-3 rounded-lg bg-secondary/50 border border-solid"
        >
          <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center shrink-0 ">
            <CreditCard className="h-5 w-5" />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-green-700">
              {formatCurrency(payment.amount)}
            </p>
            <p className="text-sm text-muted-foreground">
              {formatDate(payment.payment_date)}
            </p>
            {payment.notes && (
              <p className="text-sm text-muted-foreground truncate">
                {payment.notes}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
