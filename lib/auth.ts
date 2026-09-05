"use client";

export interface User {
  name: string;
  email: string;
  password: string;
}

const USERS_KEY = "cloud-storage-users";
const SESSION_KEY = "cloud-storage-session";

export type AuthUser = Omit<User, "password">;

export function getUsers(): User[] {
  if (typeof window === "undefined") return [];
  try {
    const data = localStorage.getItem(USERS_KEY);
    return data ? (JSON.parse(data) as User[]) : [];
  } catch {
    return [];
  }
}

function saveUsers(users: User[]) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

export function registerUser(
  name: string,
  email: string,
  password: string
): { error?: string } {
  const users = getUsers();
  const exists = users.some(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );
  if (exists) return { error: "An account with this email already exists" };
  if (password.length < 4)
    return { error: "Password must be at least 4 characters long" };
  if (!email.includes("@")) return { error: "Please enter a valid email address" };

  users.push({ name, email, password });
  saveUsers(users);

  return {};
}

export function loginUser(
  email: string,
  password: string
): { error?: string; user?: AuthUser } {
  const users = getUsers();
  const user = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase()
  );

  if (!user || user.password !== password) {
    return { error: "Invalid email or password" };
  }

  const authUser: AuthUser = { name: user.name, email: user.email };
  localStorage.setItem(SESSION_KEY, JSON.stringify(authUser));

  return { user: authUser };
}

export function getCurrentUser(): AuthUser | null {
  if (typeof window === "undefined") return null;
  try {
    const data = localStorage.getItem(SESSION_KEY);
    return data ? (JSON.parse(data) as AuthUser) : null;
  } catch {
    return null;
  }
}

export function logoutUser() {
  localStorage.removeItem(SESSION_KEY);
}