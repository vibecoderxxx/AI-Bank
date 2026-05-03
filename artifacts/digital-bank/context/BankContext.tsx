import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useGetMe,
  useListTransactions,
  type Transaction as ApiTransaction,
} from "@workspace/api-client-react";
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { useAuth } from "./AuthContext";

export interface Transaction {
  id: string;
  type: "credit" | "debit";
  title: string;
  description: string;
  amount: number;
  date: string;
  category: string;
  icon: string;
  counterpartyName: string;
  counterpartyIban: string;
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
  /**
   * Legacy no-op kept for local-only flows (Tikkie/AI assistant).
   * Real money movement now goes through useCreateTransfer + the API.
   */
  addTransaction: (
    tx: Omit<Transaction, "id" | "date" | "counterpartyName" | "counterpartyIban"> &
      Partial<Pick<Transaction, "counterpartyName" | "counterpartyIban">>,
  ) => void;
  refreshData: () => Promise<void>;
  tikkies: Tikkie[];
  createTikkie: (input: { amount: number; note: string; expiresInDays?: number }) => Tikkie;
  markTikkiePaid: (id: string, paidBy?: string) => void;
  deleteTikkie: (id: string) => void;
  submitKyc: (submission: KycSubmission) => void;
  updateProfile: (
    patch: Partial<Pick<BankData, "accountName" | "email" | "phone" | "address">>,
  ) => void;
}

function defaultCardsFor(name: string): Card[] {
  return [
    {
      id: "c1",
      name: "Digital Bank Card",
      cardholder: name,
      number: "4141 8282 2929 1001",
      last4: "1001",
      expiry: "12/28",
      balance: 0,
      type: "mastercard",
      frozen: false,
    },
    {
      id: "c2",
      name: "Cashback Card",
      cardholder: name,
      number: "5292 1144 7733 8891",
      last4: "8891",
      expiry: "06/27",
      balance: 1200.0,
      type: "visa",
      frozen: false,
    },
  ];
}

function mapTransaction(tx: ApiTransaction): Transaction {
  const isCredit = tx.type === "credit";
  return {
    id: String(tx.id),
    type: tx.type as "credit" | "debit",
    title: tx.counterpartyName || (isCredit ? "Incoming transfer" : "Outgoing transfer"),
    description: tx.description || (isCredit ? "Received via IBAN" : "Sent via IBAN"),
    amount: tx.amount,
    date: typeof tx.createdAt === "string" ? tx.createdAt : new Date(tx.createdAt).toISOString(),
    category: "Transfer",
    icon: isCredit ? "arrow-down-left" : "send",
    counterpartyName: tx.counterpartyName || "",
    counterpartyIban: tx.counterpartyIban || "",
  };
}

const emptyData: BankData = {
  accountName: "",
  email: "",
  phone: "",
  address: "",
  balance: 0,
  interestEarned: 25.8,
  savingsGoal: 10000,
  savingsProgress: 6200,
  transactions: [],
  cards: defaultCardsFor(""),
  kycStatus: "unverified",
};

interface ProfileOverlay {
  accountName?: string;
  email?: string;
  phone?: string;
  address?: string;
  kycStatus?: KycStatus;
  kyc?: KycSubmission;
}

const BankContext = createContext<BankContextType>({
  data: emptyData,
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

function overlayKey(userId: string | number | undefined | null): string {
  return `profileOverlay:${userId ?? "anon"}`;
}

export function BankProvider({ children }: { children: React.ReactNode }) {
  const { token, user: authUser } = useAuth();
  const enabled = !!token;

  const meQuery = useGetMe({ query: { enabled, staleTime: 10_000 } as any });
  const txQuery = useListTransactions({ query: { enabled, staleTime: 10_000 } as any });

  const [balanceVisible, setBalanceVisible] = useState(true);
  const [tikkies, setTikkies] = useState<Tikkie[]>([]);
  const [overlay, setOverlay] = useState<ProfileOverlay>({});

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem("tikkies");
        if (stored) setTikkies(JSON.parse(stored));
      } catch {
        // ignore
      }
    })();
  }, []);

  // Load per-user profile overlay (phone/address/kyc) whenever the
  // logged-in user changes.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(overlayKey(authUser?.id));
        if (cancelled) return;
        setOverlay(raw ? (JSON.parse(raw) as ProfileOverlay) : {});
      } catch {
        if (!cancelled) setOverlay({});
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [authUser?.id]);

  const persistOverlay = useCallback(
    async (next: ProfileOverlay) => {
      try {
        await AsyncStorage.setItem(overlayKey(authUser?.id), JSON.stringify(next));
      } catch {
        // ignore
      }
    },
    [authUser?.id],
  );

  const persistTikkies = useCallback(async (next: Tikkie[]) => {
    try {
      await AsyncStorage.setItem("tikkies", JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const createTikkie: BankContextType["createTikkie"] = useCallback(
    (input) => {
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
    },
    [persistTikkies],
  );

  const markTikkiePaid: BankContextType["markTikkiePaid"] = useCallback(
    (id, paidBy) => {
      setTikkies((prev) => {
        const next = prev.map((t) =>
          t.id === id
            ? { ...t, status: "paid" as const, paidBy: paidBy || t.paidBy, paidAt: new Date().toISOString() }
            : t,
        );
        persistTikkies(next);
        return next;
      });
    },
    [persistTikkies],
  );

  const deleteTikkie: BankContextType["deleteTikkie"] = useCallback(
    (id) => {
      setTikkies((prev) => {
        const next = prev.filter((t) => t.id !== id);
        persistTikkies(next);
        return next;
      });
    },
    [persistTikkies],
  );

  const toggleBalanceVisibility = useCallback(() => {
    setBalanceVisible((v) => !v);
  }, []);

  const refreshData = useCallback(async () => {
    await Promise.all([meQuery.refetch(), txQuery.refetch()]);
  }, [meQuery, txQuery]);

  const data: BankData = useMemo(() => {
    const me = meQuery.data ?? authUser;
    const apiName = me?.name ?? "";
    const apiEmail = me?.email ?? "";
    const balance = typeof me?.balance === "number" ? me.balance : 0;
    const transactions = (txQuery.data ?? []).map(mapTransaction);
    const accountName = overlay.accountName || apiName;
    return {
      accountName,
      email: overlay.email || apiEmail,
      phone: overlay.phone ?? "",
      address: overlay.address ?? "",
      balance,
      interestEarned: 25.8,
      savingsGoal: 10000,
      savingsProgress: 6200,
      transactions,
      cards: defaultCardsFor(accountName || "Cardholder"),
      kycStatus: overlay.kycStatus ?? "unverified",
      kyc: overlay.kyc,
    };
  }, [meQuery.data, txQuery.data, authUser, overlay]);

  const updateProfile: BankContextType["updateProfile"] = useCallback(
    (patch) => {
      setOverlay((prev) => {
        const next: ProfileOverlay = { ...prev, ...patch };
        persistOverlay(next);
        return next;
      });
    },
    [persistOverlay],
  );

  const submitKyc: BankContextType["submitKyc"] = useCallback(
    (submission) => {
      setOverlay((prev) => {
        const next: ProfileOverlay = {
          ...prev,
          kycStatus: "verified",
          kyc: { ...submission, submittedAt: new Date().toISOString() },
          accountName: submission.fullName || prev.accountName,
          address: submission.address || prev.address,
        };
        persistOverlay(next);
        return next;
      });
    },
    [persistOverlay],
  );

  return (
    <BankContext.Provider
      value={{
        data,
        balanceVisible,
        toggleBalanceVisibility,
        addTransaction: () => {
          // Legacy local-only flows (Tikkie/AI assistant) call this.
          // Money movement is API-driven now; nothing to mutate here.
        },
        refreshData,
        tikkies,
        createTikkie,
        markTikkiePaid,
        deleteTikkie,
        submitKyc,
        updateProfile,
      }}
    >
      {children}
    </BankContext.Provider>
  );
}

export function useBankData() {
  return useContext(BankContext);
}
