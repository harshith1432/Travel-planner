import nodemailer from "nodemailer";
import { PUBLIC_URL } from "./env.js";

/** Email needs a mail server (SMTP_URL, MAIL_FROM) and the site's address for links (PUBLIC_URL). */
export const mailEnabled = () => Boolean(process.env.SMTP_URL && process.env.MAIL_FROM && PUBLIC_URL);

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: { name: "", address: to }, subject, text });
}
