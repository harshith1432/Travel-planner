import nodemailer from "nodemailer";
import { prisma } from "../db.js";
import { PUBLIC_URL } from "../env.js";

/**
 * "Tell someone if I do not check in." It needs an email server (SMTP_URL, MAIL_FROM) and
 * the site's address (PUBLIC_URL); without all three the feature is off and says so.
 */
export const checkInsEnabled = () => Boolean(process.env.SMTP_URL && process.env.MAIL_FROM && PUBLIC_URL);

const GRACE_MS = 10 * 60 * 1000;
const EVERY_MS = 60 * 1000;

async function sendMail(to: string, subject: string, text: string): Promise<void> {
  await nodemailer.createTransport(process.env.SMTP_URL).sendMail({ from: process.env.MAIL_FROM, to: { name: "", address: to }, subject, text });
}

const inIndia = (date: Date) => date.toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) + " (India time)";
/** Names go into an email subject, so they must stay on one line. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export async function askContact(checkIn: { contactName: string; contactEmail: string; contactToken: string; dueAt: Date }, traveller: string): Promise<void> {
  const name = oneLine(traveller);
  await sendMail(
    checkIn.contactEmail,
    `${name} asks you to be their travel contact`,
    `Hello ${oneLine(checkIn.contactName)},

${name} is travelling and would like us to email you if they do not check in by ${inIndia(checkIn.dueAt)}.

Please say yes or no here:
${PUBLIC_URL}/check-in/${checkIn.contactToken}

If you do nothing, we will not email you again about this. Travel Saathi does not contact the police or any emergency service.`
  );
}

/** Emails the contacts of travellers who are late. Returns how many emails went out. */
export async function sendDueCheckIns(now = new Date()): Promise<number> {
  if (!checkInsEnabled()) return 0;
  // Nobody agreed in time, so there is nobody we may email.
  await prisma.checkIn.updateMany({ where: { status: "awaiting_contact", dueAt: { lt: now } }, data: { status: "expired" } });
  const due = await prisma.checkIn.findMany({ where: { status: "active", dueAt: { lt: new Date(now.getTime() - GRACE_MS) } }, include: { user: { select: { name: true } } }, take: 50 });
  let sent = 0;
  for (const checkIn of due) {
    // Claim it first, so two servers or a timer and a job cannot both send it.
    const { count } = await prisma.checkIn.updateMany({ where: { id: checkIn.id, status: "active", dueAt: checkIn.dueAt }, data: { status: "alerted", alertedAt: now } });
    if (!count) continue;
    const name = oneLine(checkIn.user.name);
    const place = checkIn.lat !== null && checkIn.lon !== null ? `\nThe place they saved when they set this up (not where they are now):\nhttps://www.google.com/maps/search/?api=1&query=${checkIn.lat},${checkIn.lon}\n` : "";
    try {
      await sendMail(
        checkIn.contactEmail,
        `${name} has not checked in`,
        `Hello ${oneLine(checkIn.contactName)},

${name} planned to check in by ${inIndia(checkIn.dueAt)} and has not done so.

This may only mean a flat battery or no signal. Try calling them first. If you cannot reach them and you are worried, call 112 in India.
${checkIn.note ? `\nTheir note: ${checkIn.note}\n` : ""}${place}
Travel Saathi has not contacted the police or any emergency service.`
      );
      sent++;
    } catch (err) {
      console.error("[check-in] Email failed and will be tried again:", err);
      await prisma.checkIn.updateMany({ where: { id: checkIn.id, status: "alerted" }, data: { status: "active", alertedAt: null } });
    }
  }
  return sent;
}

export function startCheckInTimer(): void {
  if (!checkInsEnabled()) return;
  setInterval(() => {
    sendDueCheckIns().catch((err) => console.error("[check-in] Could not look for late check-ins:", err));
  }, EVERY_MS).unref();
}
