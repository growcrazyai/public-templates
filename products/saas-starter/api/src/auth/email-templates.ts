export type AuthDelivery = {
  to: string;
  subject: string;
  text: string;
};

export type AuthDeliveryAdapter = (message: AuthDelivery) => Promise<void>;

export function verificationEmail(
  name: string,
  email: string,
  token: string,
): AuthDelivery {
  return {
    to: email,
    subject: "Verify your Northstar Workspace account",
    text: `Hi ${name},\n\nUse this single-use verification token:\n\n${token}\n\nIt expires in one hour.`,
  };
}

export function passwordResetEmail(
  name: string,
  email: string,
  token: string,
): AuthDelivery {
  return {
    to: email,
    subject: "Reset your Northstar Workspace password",
    text: `Hi ${name},\n\nUse this single-use password reset token:\n\n${token}\n\nIt expires in one hour. If you did not request this, ignore this message.`,
  };
}
