export type UserRole = "admin" | "customer";

export type AuthenticatedUser = {
  id: string;
  email: string | null;
};

export type ViewerProfile = {
  id: string;
  email: string;
  displayName: string;
  role: UserRole;
};

export type AuthContext =
  | { status: "anonymous" }
  | {
      status: "authenticated";
      user: AuthenticatedUser;
      profile: ViewerProfile | null;
    }
  | { status: "error" };

export type Viewer = AuthenticatedUser & {
  displayName: string;
  role: UserRole;
};
