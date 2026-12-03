/**
 * FICTIONAL sample dataset for demonstration. No real people, accounts or records.
 */
import type { Transaction } from "@/types/financial";

const day = (offsetDays: number, hh: number, mm: number) => {
  const d = new Date();
  d.setDate(d.getDate() - offsetDays);
  d.setHours(hh, mm, 0, 0);
  return d.toISOString();
};

export function getSampleTransactions(): Transaction[] {
  const rows: Omit<Transaction, "id">[] = [
    { amount: 450, timestamp: day(6, 9, 12), merchant: "Chai Point Café", category: "Food & dining", paymentMethod: "UPI", location: "Bengaluru, KA", description: "Morning coffee" },
    { amount: 2340, timestamp: day(6, 19, 40), merchant: "FreshKart Groceries", category: "Groceries", paymentMethod: "Card", location: "Bengaluru, KA" },
    { amount: 1299, timestamp: day(5, 13, 5), merchant: "StreamFlix", category: "Entertainment", paymentMethod: "Card", location: "Online", description: "Monthly subscription" },
    { amount: 49999, timestamp: day(5, 2, 47), merchant: "QuickRewards Pvt Ltd", category: "Transfer", paymentMethod: "UPI", location: "Unknown", description: "Collect request: 'claim your cashback prize'" },
    { amount: 1850, timestamp: day(4, 11, 30), merchant: "City Power Board", category: "Utilities", paymentMethod: "Bank transfer", location: "Bengaluru, KA", description: "Electricity bill" },
    { amount: 8999, timestamp: day(4, 16, 22), merchant: "UrbanStyle Apparel", category: "Shopping", paymentMethod: "Card", location: "Bengaluru, KA" },
    { amount: 125000, timestamp: day(3, 3, 15), merchant: "Crypto Gains Hub", category: "Investment", paymentMethod: "Bank transfer", location: "Overseas", description: "Guaranteed 3x returns scheme" },
    { amount: 320, timestamp: day(3, 8, 50), merchant: "Metro Transit", category: "Travel", paymentMethod: "UPI", location: "Bengaluru, KA" },
    { amount: 15000, timestamp: day(2, 23, 58), merchant: "Unknown UPI ID 98xxxx", category: "Transfer", paymentMethod: "UPI", location: "Kolkata, WB", description: "Payment request from unknown contact" },
    { amount: 15000, timestamp: day(2, 23, 59), merchant: "Unknown UPI ID 98xxxx", category: "Transfer", paymentMethod: "UPI", location: "Kolkata, WB", description: "Repeated request" },
    { amount: 760, timestamp: day(1, 20, 15), merchant: "Spice Route Kitchen", category: "Food & dining", paymentMethod: "UPI", location: "Bengaluru, KA" },
    { amount: 34500, timestamp: day(1, 14, 0), merchant: "SkyHigh Airlines", category: "Travel", paymentMethod: "Card", location: "Online", description: "Flight booking" },
    { amount: 2200, timestamp: day(0, 10, 5), merchant: "WellCare Pharmacy", category: "Healthcare", paymentMethod: "Card", location: "Bengaluru, KA" },
    { amount: 9800, timestamp: day(0, 4, 10), merchant: "KYC Update Desk", category: "Other", paymentMethod: "UPI", location: "Unknown", description: "Link asked to pay to 'reactivate' account" },
  ];
  return rows.map((r, i) => ({ id: `DEMO-${String(i + 1).padStart(3, "0")}`, ...r }));
}

export const SAMPLE_CSV = `amount,timestamp,merchant,category,paymentMethod,location,description
450,2026-11-28T09:12:00,Chai Point Café,Food & dining,UPI,"Bengaluru, KA",Morning coffee
49999,2026-11-29T02:47:00,QuickRewards Pvt Ltd,Transfer,UPI,Unknown,Collect request for cashback prize
1850,2026-11-30T11:30:00,City Power Board,Utilities,Bank transfer,"Bengaluru, KA",Electricity bill
125000,2026-12-01T03:15:00,Crypto Gains Hub,Investment,Bank transfer,Overseas,Guaranteed returns scheme
760,2026-12-02T20:15:00,Spice Route Kitchen,Food & dining,UPI,"Bengaluru, KA",
`;
