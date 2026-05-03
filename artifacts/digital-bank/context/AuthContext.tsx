import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQueryClient } from "@tanstack/react-query";
import { setAuthTokenGetter, type Account } from "@workspace/api-client-react";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

const TOKEN_KEY = "auth.token";
const USER_KEY = "auth.user";

interface AuthState {
  token: string | null;
  user: Account | null;
  isLoading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<void>;
  signOut: () => Promise<void>;
  setUser: (u: Account) => void;
}

const AuthContext = createContext<AuthState>({
  token: null,
  user: null,
  isLoading: true,
  signIn: async () => {},
  signUp: async () => {},
  signOut: async () => {},
  setUser: () => {},
});

function getBaseUrl(): string {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  return domain ? `https://${domain}` : "";
}

async function postJson<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${getBaseUrl()}/api${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body),
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const msg =
      (data && typeof data === "object" && "error" in data && (data as any).error) ||
      `Request failed (${res.status})`;
    throw new Error(String(msg));
  }
  return data as T;
}

interface AuthResult {
  token: string;
  user: Account;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUserState] = useState<Account | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);

  // Register the bearer-token getter once.
  useEffect(() => {
    setAuthTokenGetter(() => tokenRef.current);
    return () => setAuthTokenGetter(null);
  }, []);

  // Restore session from storage on first mount.
  useEffect(() => {
    (async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem(TOKEN_KEY),
          AsyncStorage.getItem(USER_KEY),
        ]);
        if (storedToken) {
          tokenRef.current = storedToken;
          setToken(storedToken);
        }
        if (storedUser) {
          try {
            setUserState(JSON.parse(storedUser) as Account);
          } catch {
            // ignore
          }
        }
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  const persistSession = useCallback(async (t: string, u: Account) => {
    tokenRef.current = t;
    setToken(t);
    setUserState(u);
    await Promise.all([
      AsyncStorage.setItem(TOKEN_KEY, t),
      AsyncStorage.setItem(USER_KEY, JSON.stringify(u)),
    ]);
    await queryClient.invalidateQueries();
  }, [queryClient]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const res = await postJson<AuthResult>("/auth/login", { email, password });
      await persistSession(res.token, res.user);
    },
    [persistSession],
  );

  const signUp = useCallback(
    async (email: string, password: string, name: string) => {
      const res = await postJson<AuthResult>("/auth/signup", { email, password, name });
      await persistSession(res.token, res.user);
    },
    [persistSession],
  );

  const signOut = useCallback(async () => {
    const t = tokenRef.current;
    tokenRef.current = null;
    setToken(null);
    setUserState(null);
    await Promise.all([
      AsyncStorage.removeItem(TOKEN_KEY),
      AsyncStorage.removeItem(USER_KEY),
    ]);
    queryClient.clear();
    if (t) {
      // Best-effort server-side logout; ignore errors.
      try {
        await fetch(`${getBaseUrl()}/api/auth/logout`, {
          method: "POST",
          headers: { authorization: `Bearer ${t}` },
        });
      } catch {
        // ignore
      }
    }
  }, [queryClient]);

  const setUser = useCallback((u: Account) => {
    setUserState(u);
    AsyncStorage.setItem(USER_KEY, JSON.stringify(u)).catch(() => {});
  }, []);

  return (
    <AuthContext.Provider value={{ token, user, isLoading, signIn, signUp, signOut, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
