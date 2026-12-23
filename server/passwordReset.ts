import crypto from "crypto";
import jwt from "jsonwebtoken";
import { JWT_SECRET, PUBLIC_URL } from "./env.js";
import { sendMail } from "./mail.js";

const VALID_MINUTES = 30;
// Its own key, so a reset link can never pass as a session or the other way round.
const RESET_KEY = Buffer.from(crypto.hkdfSync("sha256", JWT_SECRET, "", "password reset link", 32));

interface ResetClaims {
  userId: string;
  /** The link stops working once this number changes, which happens when it is used. */
  sessionVersion: number;
}

/** Reads the token of a reset link. Null if it is made up or too old. */
export function readResetToken(token: string): ResetClaims | null {
  try {
    const { userId, sessionVersion } = jwt.verify(token, RESET_KEY, { algorithms: ["HS256"] }) as unknown as ResetClaims;
    return { userId, sessionVersion };
  } catch {
    return null;
  }
}

export async function sendResetLink(user: { id: string; email: string; language: string; sessionVersion: number }): Promise<void> {
  const claims: ResetClaims = { userId: user.id, sessionVersion: user.sessionVersion };
  const token = jwt.sign(claims, RESET_KEY, { algorithm: "HS256", expiresIn: VALID_MINUTES * 60 });
  // After the #, so the token is never sent to a server or written to its logs when the page opens.
  const link = `${PUBLIC_URL}/reset-password#${token}`;
  if (user.language === "hi") {
    await sendMail(
      user.email,
      "अपना Travel Saathi पासवर्ड बदलें",
      `नमस्ते,

नया पासवर्ड चुनने के लिए यह लिंक खोलें:
${link}

यह लिंक ${VALID_MINUTES} मिनट तक और सिर्फ़ एक बार काम करता है।

अगर आपने यह नहीं माँगा था, तो इस ईमेल को अनदेखा करें। आपका पासवर्ड नहीं बदलेगा।`
    );
    return;
  }
  await sendMail(
    user.email,
    "Reset your Travel Saathi password",
    `Hello,

Open this link to choose a new password:
${link}

It works once, for ${VALID_MINUTES} minutes.

If you did not ask for this, ignore this email. Your password stays the same.`
  );
}
