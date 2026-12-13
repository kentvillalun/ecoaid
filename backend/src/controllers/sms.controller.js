import { prisma } from "../config/db.js";
import { isPhone } from "../utils/cleanInput.js";
import { formatFullName } from "../utils/formatFullName.js";
import { getProgramBalances } from "../utils/residentPoints.js";
import { sendSms } from "../utils/sms.js";
import {
  announcementMessage,
  rewardMessage,
  showPoints,
  smsCredits,
} from "../utils/smsMessage.js";

// a send with no finish time after this long was cut off by a server restart
const STALE_AFTER_MS = 30 * 60 * 1000;
const BATCH_SIZE = 1000; // Semaphore's limit per call
const PAUSE_MS = 600; // one call per resident stays under 120 calls a minute

const getReachableResidents = async (barangayId) => {
  const residents = await prisma.user.findMany({
    where: { barangayId, role: "RESIDENT", isActive: true, isVerified: true },
    select: { id: true, firstName: true, phoneNumber: true },
  });

  return residents.filter((resident) => isPhone(resident.phoneNumber));
};

const buildRewardNotice = async (barangay, targetId) => {
  const item = await prisma.rewardItem.findFirst({
    where: { id: targetId, barangayId: barangay.id },
    select: {
      name: true,
      pointCost: true,
      quantity: true,
      programId: true,
      program: { select: { name: true, isActive: true } },
      rewardReleases: { select: { quantity: true } },
    },
  });

  if (!barangay.hasRewardInventory || !item) {
    return { status: 404, error: "Reward item not found" };
  }
  if (!item.program.isActive) {
    return { status: 400, error: "This item's program is not active" };
  }
  const released = item.rewardReleases.reduce((sum, r) => sum + r.quantity, 0);
  if (item.quantity - released <= 0) {
    return { status: 400, error: "This item is out of stock" };
  }

  const [residents, balances] = await Promise.all([
    getReachableResidents(barangay.id),
    getProgramBalances(item.programId),
  ]);

  const text = (firstName, points) =>
    rewardMessage({
      barangay: barangay.name,
      firstName,
      points,
      program: item.program.name,
      item: item.name,
      cost: item.pointCost,
    });

  const recipients = residents
    .filter((resident) => (balances[resident.id] ?? 0) >= item.pointCost)
    .map((resident) => ({
      phone: resident.phoneNumber,
      message: text(resident.firstName, showPoints(balances[resident.id])),
    }));

  return {
    title: item.name,
    template: text("{name}", "{points}"),
    recipients,
  };
};

const buildAnnouncementNotice = async (barangay, targetId) => {
  const announcement = await prisma.announcement.findFirst({
    where: { id: targetId, barangayId: barangay.id },
    select: { title: true, content: true },
  });

  if (!announcement) return { status: 404, error: "Announcement not found" };

  const message = announcementMessage({
    barangay: barangay.name,
    ...announcement,
  });
  const residents = await getReachableResidents(barangay.id);

  return {
    title: announcement.title,
    template: message,
    recipients: residents.map((r) => ({ phone: r.phoneNumber, message })),
  };
};

const buildNotice = async (barangayId, kind, targetId) => {
  if (!["REWARD", "ANNOUNCEMENT"].includes(kind) || !targetId) {
    return { status: 400, error: "Required fields are missing" };
  }

  const barangay = await prisma.barangay.findUnique({
    where: { id: barangayId },
    select: { id: true, name: true, hasRewardInventory: true },
  });

  return kind === "REWARD"
    ? buildRewardNotice(barangay, targetId)
    : buildAnnouncementNotice(barangay, targetId);
};

const previewSms = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { kind, targetId } = req.query;
    const notice = await buildNotice(barangayId, kind, targetId);

    if (notice.error) {
      return res.status(notice.status).json({ error: notice.error });
    }

    const lastSent = await prisma.smsBroadcast.findFirst({
      where: { barangayId, kind, targetId },
      select: { createdAt: true, recipientCount: true },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      message: notice.recipients[0]?.message ?? notice.template,
      recipientCount: notice.recipients.length,
      credits: notice.recipients.reduce((sum, r) => sum + smsCredits(r.message), 0),
      lastSent,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const pause = () => new Promise((resolve) => setTimeout(resolve, PAUSE_MS));

const deliver = async (broadcastId, kind, recipients) => {
  let sentCount = 0;
  let failedCount = 0;

  const count = ({ sent, failed }) => {
    sentCount += sent;
    failedCount += failed;
  };

  if (kind === "ANNOUNCEMENT") {
    for (let start = 0; start < recipients.length; start += BATCH_SIZE) {
      const batch = recipients.slice(start, start + BATCH_SIZE);
      count(await sendSms(batch.map((r) => r.phone), batch[0].message));
    }
  } else {
    for (const recipient of recipients) {
      count(await sendSms([recipient.phone], recipient.message));
      await pause();
    }
  }

  await prisma.smsBroadcast.update({
    where: { id: broadcastId },
    data: { sentCount, failedCount, finishedAt: new Date() },
  });
};

const sendSmsNotice = async (req, res) => {
  try {
    const { barangayId, id, role } = req.user;
    const { kind, targetId } = req.body ?? {};
    const notice = await buildNotice(barangayId, kind, targetId);

    if (notice.error) {
      return res.status(notice.status).json({ error: notice.error });
    }

    if (notice.recipients.length === 0) {
      return res.status(400).json({ error: "No resident can receive this text" });
    }

    const user = await prisma.user.findUnique({
      where: { id },
      select: { firstName: true, middleName: true, lastName: true },
    });

    // shortcut: two presses at the same instant both pass, add a unique key if it happens
    const stillSending = await prisma.smsBroadcast.findFirst({
      where: {
        barangayId,
        kind,
        targetId,
        finishedAt: null,
        createdAt: { gt: new Date(Date.now() - STALE_AFTER_MS) },
      },
    });

    if (stillSending) {
      return res.status(400).json({ error: "This is already being sent" });
    }

    const broadcast = await prisma.smsBroadcast.create({
      data: {
        barangayId,
        kind,
        targetId,
        title: notice.title,
        message: notice.template,
        recipientCount: notice.recipients.length,
        performedBy: formatFullName(user),
        performedByRole: role,
      },
    });

    deliver(broadcast.id, kind, notice.recipients).catch((error) =>
      console.error("SMS send failed:", error),
    );

    return res.status(202).json({ message: "Sending started" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const statusOf = (broadcast) => {
  if (broadcast.finishedAt) return "SENT";
  const age = Date.now() - broadcast.createdAt.getTime();
  return age > STALE_AFTER_MS ? "INTERRUPTED" : "SENDING";
};

const getSmsHistory = async (req, res) => {
  try {
    const broadcasts = await prisma.smsBroadcast.findMany({
      where: { barangayId: req.user.barangayId },
      orderBy: { createdAt: "desc" },
    });

    return res.status(200).json({
      broadcasts: broadcasts.map((b) => ({ ...b, status: statusOf(b) })),
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export { previewSms, sendSmsNotice, getSmsHistory };
