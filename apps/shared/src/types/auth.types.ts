export type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED";

export type AuthUser = {
  id: string;
  name: string;
  email: string;
  status: UserStatus;
  role?: {
    id: string;
    name: string;
  };
  outlet?: {
    id: string;
    name: string;
  } | null;
};

export type AuthTokens = {
  accessToken: string;
  refreshToken: string;
  expiresIn?: number;
};

export type LoginResponse = AuthTokens & {
  user: AuthUser;
};
