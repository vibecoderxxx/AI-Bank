import AsyncStorage from "@react-native-async-storage/async-storage";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

export interface Transaction {
  id: string;
  type: "credit" | "debit";
  title: string;
  description: string;
  amount: number;
  date: string;
  category: string;
  icon: string;
}

export interface Card {
  id: string;
  name: string;
  cardholder: string;
  number: string;
  last4: string;
  expiry: string;
  balance: number;
  type: "visa" | "mastercard";
  frozen: boolean;
}

export interface Tikkie {
  id: string;
  amount: number;
  note: string;
  link: string;
  createdAt: string;
  expiresAt: string;
  status: "open" | "paid" | "expired";
  paidBy?: string;
  paidAt?: string;
}

export type KycStatus = "unverified" | "pending" | "verified";

export interface KycSubmission {
  fullName: string;
  dateOfBirth: string;
  nationality: string;
  address: string;
  idType: "passport" | "id_card" | "drivers_license";
  idFrontUri?: string;
  idBackUri?: string;
  selfieUri?: string;
  submittedAt?: string;
}

export interface BankData {
  accountName: string;
  email: string;
  phone: string;
  address: string;
  balance: number;
  interestEarned: number;
  transactions: Transaction[];
  cards: Card[];
  savingsGoal: number;
  savingsProgress: number;
  tikkies?: Tikkie[];
  kycStatus: KycStatus;
  kyc?: KycSubmission;
}

interface BankContextType {
  data: BankData;
  balanceVisible: boolean;
  toggleBalanceVisibility: () => void;
  addTransaction: (tx: Omit<Transaction, "id" | "date">) => void;
  refreshData: () => Promise<void>;
  tikkies: Tikkie[];
  createTikkie: (input: { amount: number; note: string; expiresInDays?: number }) => Tikkie;
  markTikkiePaid: (id: string, paidBy?: string) => void;
  deleteTikkie: (id: string) => void;
  submitKyc: (submission: KycSubmission) => void;
  updateProfile: (patch: Partial<Pick<BankData, "accountName" | "email" | "phone" | "address">>) => void;
}

const defaultData: BankData = {
  accountName: "Diana Thompson",
  email: "diana.thompson@example.com",
  phone: "+31 6 1234 5678",
  address: "Prinsengracht 263, 1016 GV Amsterdam",
  balance: 6820.00,
  interestEarned: 25.80,
  savingsGoal: 10000,
  savingsProgress: 6200,
  kycStatus: "unverified",
  transactions: [
    {
      id: "1",
      type: "debit",
      title: "Netflix",
      description: "Monthly subscription",
      amount: -15.99,
      date: "2026-04-15T10:30:00",
      category: "Entertainment",
      icon: "tv",
    },
    {
      id: "2",
      type: "credit",
      title: "Salary",
      description: "Monthly salary",
      amount: 3200.00,
      date: "2026-04-14T09:00:00",
      category: "Income",
      icon: "briefcase",
    },
    {
      id: "3",
      type: "debit",
      title: "Starbucks",
      description: "Coffee & snacks",
      amount: -12.50,
      date: "2026-04-13T08:15:00",
      category: "Food",
      icon: "coffee",
    },
    {
      id: "4",
      type: "debit",
      title: "Grab",
      description: "Ride to work",
      amount: -8.40,
      date: "2026-04-12T07:45:00",
      category: "Transport",
      icon: "truck",
    },
    {
      id: "5",
      type: "credit",
      title: "Freelance",
      description: "Design project",
      amount: 850.00,
      date: "2026-04-11T15:00:00",
      category: "Income",
      icon: "zap",
    },
    {
      id: "6",
      type: "debit",
      title: "Grocery",
      description: "Weekly groceries",
      amount: -67.30,
      date: "2026-04-10T14:20:00",
      category: "Food",
      icon: "shopping-cart",
    },
    {
      id: "7",
      type: "debit",
      title: "Electricity",
      description: "April utility bill",
      amount: -95.00,
      date: "2026-04-09T11:00:00",
      category: "Utilities",
      icon: "zap",
    },
  ],
  cards: [
    {
      id: "c1",
      name: "Digital Bank Card",
      cardholder: "Diana Thompson",
      number: "4141 8282 2929 1001",
      last4: "1001",
      expiry: "12/28",
      balance: 6820.00,
      type: "mastercard",
      frozen: false,
    },
    {
      id: "c2",
      name: "Cashback Card",
      cardholder: "Diana Thompson",
      number: "5292 1144 7733 8891",
      last4: "8891",
      expiry: "06/27",
      balance: 1200.00,
      type: "visa",
      frozen: false,
    },
  ],
};

const BankContext = createContext<BankContextType>({
  data: defaultData,
  balanceVisible: true,
  toggleBalanceVisibility: () => {},
  addTransaction: () => {},
  refreshData: async () => {},
  tikkies: [],
  createTikkie: () => ({
    id: "",
    amount: 0,
    note: "",
    link: "",
    createdAt: "",
    expiresAt: "",
    status: "open",
  }),
  markTikkiePaid: () => {},
  deleteTikkie: () => {},
  submitKyc: () => {},
  updateProfile: () => {},
});

export function BankProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<BankData>(defaultData);
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [tikkies, setTikkies] = useState<Tikkie[]>([]);

  useEffect(() => {
    loadData();
    loadTikkies();
  }, []);

  const loadTikkies = async () => {
    try {
      const stored = await AsyncStorage.getItem("tikkies");
      if (stored) setTikkies(JSON.parse(stored));
    } catch {}
  };

  const persistTikkies = async (next: Tikkie[]) => {
    try {
      await AsyncStorage.setItem("tikkies", JSON.stringify(next));
    } catch {}
  };

  const createTikkie: BankContextType["createTikkie"] = useCallback((input) => {
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const slug = Math.random().toString(36).slice(2, 10);
    const days = input.expiresInDays ?? 14;
    const now = new Date();
    const expires = new Date(now.getTime() + days * 86400000);
    const tikkie: Tikkie = {
      id,
      amount: Math.max(0, Math.round(input.amount * 100) / 100),
      note: input.note.trim() || "Payment request",
      link: `https://tikkie.bank/p/${slug}`,
      createdAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      status: "open",
    };
    setTikkies((prev) => {
      const next = [tikkie, ...prev];
      persistTikkies(next);
      return next;
    });
    return tikkie;
  }, []);

  const markTikkiePaid: BankContextType["markTikkiePaid"] = useCallback((id, paidBy) => {
    setTikkies((prev) => {
      const next = prev.map((t) =>
        t.id === id
          ? { ...t, status: "paid" as const, paidBy: paidBy || t.paidBy, paidAt: new Date().toISOString() }
          : t,
      );
      persistTikkies(next);
      return next;
    });
  }, []);

  const deleteTikkie: BankContextType["deleteTikkie"] = useCallback((id) => {
    setTikkies((prev) => {
      const next = prev.filter((t) => t.id !== id);
      persistTikkies(next);
      return next;
    });
  }, []);

  const loadData = async () => {
    try {
      const stored = await AsyncStorage.getItem("bankData");
      if (stored) {
        const parsed = JSON.parse(stored) as BankData;
        // Migrate: if stored cards lack new fields (cardholder/number), reset to defaults
        const hasNewSchema = Array.isArray(parsed.cards) && parsed.cards.every(
          (c) => typeof (c as Card).cardholder === "string" && typeof (c as Card).number === "string"
        );
        const hasProfileFields = typeof parsed.email === "string" && typeof parsed.kycStatus === "string";
        if (!hasNewSchema || !hasProfileFields || parsed.accountName === "Main Account") {
          await AsyncStorage.setItem("bankData", JSON.stringify(defaultData));
          setData(defaultData);
          return;
        }
        setData(parsed);
      }
    } catch {}
  };

  const saveData = async (newData: BankData) => {
    try {
      await AsyncStorage.setItem("bankData", JSON.stringify(newData));
    } catch {}
  };

  const toggleBalanceVisibility = useCallback(() => {
    setBalanceVisible((v) => !v);
  }, []);

  const addTransaction = useCallback((tx: Omit<Transaction, "id" | "date">) => {
    setData((prev) => {
      const newTx: Transaction = {
        ...tx,
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        date: new Date().toISOString(),
      };
      const updated: BankData = {
        ...prev,
        balance: prev.balance + tx.amount,
        transactions: [newTx, ...prev.transactions],
      };
      saveData(updated);
      return updated;
    });
  }, []);

  const refreshData = useCallback(async () => {
    await loadData();
  }, []);

  const updateProfile: BankContextType["updateProfile"] = useCallback((patch) => {
    setData((prev) => {
      const updated: BankData = { ...prev, ...patch };
      saveData(updated);
      return updated;
    });
  }, []);

  const submitKyc: BankContextType["submitKyc"] = useCallback((submission) => {
    setData((prev) => {
      const updated: BankData = {
        ...prev,
        kycStatus: "verified",
        kyc: { ...submission, submittedAt: new Date().toISOString() },
        accountName: submission.fullName || prev.accountName,
        address: submission.address || prev.address,
      };
      saveData(updated);
      return updated;
    });
  }, []);

  return (
    <BankContext.Provider value={{ data, balanceVisible, toggleBalanceVisibility, addTransaction, refreshData, tikkies, createTikkie, markTikkiePaid, deleteTikkie, submitKyc, updateProfile }}>
      {children}
    </BankContext.Provider>
  );
}

export function useBankData() {
  return useContext(BankContext);
}
