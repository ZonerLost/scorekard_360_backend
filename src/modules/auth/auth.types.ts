export type RegisterInput = {
  email: string;
  username: string;
  password: string;
  role?: "user" | "broker" | "admin";
  brokerCode?: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type ChangePasswordInput = {
  currentPassword: string;
  newPassword: string;
};



export type ForgotPasswordInput = {
  email: string;
};

export type ResetPasswordInput = {
  token: string;
  password: string;
};
