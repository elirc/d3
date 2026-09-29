import { flushUsageToStripe } from "@/lib/services/billing";

export const flushUsageJob = async () => {
  const now = new Date();
  const periodEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 0, 23, 59, 59, 999));
  const periodStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 1, 1));

  await flushUsageToStripe(periodStart, periodEnd);
};
