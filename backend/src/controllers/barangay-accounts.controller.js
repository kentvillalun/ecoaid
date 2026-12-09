import bcrypt from "bcryptjs";
import { prisma } from "../config/db.js";
import { BARANGAY_ROLES } from "./auth.controller.js";
import {
  cleanMiddleName,
  cleanName,
  cleanPhone,
  cleanText,
  isPhone,
} from "../utils/cleanInput.js";
import { createCoreMaterials } from "../utils/coreMaterials.js";

const getBarangays = async (req, res) => {
  try {
    const barangays = await prisma.barangay.findMany({
      orderBy: {
        createdAt: "desc",
      },
      select: {
        name: true,
        municipality: true,
        province: true,
        contactNumber: true,
        createdAt: true,
        hasCollectionRequests: true,
        hasLeaderboard: true,
        hasRedemptionManagement: true,
        hasRewardInventory: true,
        id: true,
      },
    });

    return res
      .status(200)
      .json({ message: "Barangays fetched successful", barangays });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const registerBarangay = async (req, res) => {
  try {
    let {
      name,
      municipality,
      province,
      zipCode,
      contactNumber,
      themeAccent,
      hasCollectionRequests,
      hasRedemptionManagement,
      hasRewardInventory,
      hasLeaderboard,
    } = req.body ?? {};

    name = cleanText(name);
    municipality = cleanText(municipality);
    province = cleanText(province);
    contactNumber = cleanPhone(contactNumber);

    if (
      !name ||
      !municipality ||
      !province ||
      !zipCode ||
      !contactNumber ||
      !themeAccent
    ) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (!isPhone(contactNumber)) {
      return res.status(400).json({ error: "Enter a valid 11-digit contact number" });
    }

    const existingZip = await prisma.barangay.findFirst({ where: { zipCode } });
    if (existingZip) {
      return res
        .status(400)
        .json({ error: "A barangay with this zip code is already registered" });
    }

    const existingContact = await prisma.barangay.findFirst({
      where: { contactNumber },
    });
    if (existingContact) {
      return res.status(400).json({
        error: "A barangay with this contact number is already registered",
      });
    }

    await prisma.$transaction(async (tx) => {
      const barangay = await tx.barangay.create({
        data: {
          name,
          municipality,
          province,
          zipCode,
          contactNumber,
          themeAccent,
          hasCollectionRequests,
          hasRedemptionManagement,
          hasRewardInventory,
          hasLeaderboard,
        },
      });

      await createCoreMaterials(tx, barangay.id);
    });

    return res.status(201).json({ message: "Barangay registered successful" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const editBarangay = async (req, res) => {
  try {
    const {
      name,
      municipality,
      province,
      zipCode,
      contactNumber,
      themeAccent,
      hasCollectionRequests,
      hasRedemptionManagement,
      hasRewardInventory,
      hasLeaderboard,
    } = req.body ?? {};
    const { id } = req.params;

    const data = {};
    if (name !== undefined) data.name = cleanText(name);
    if (municipality !== undefined) data.municipality = cleanText(municipality);
    if (province !== undefined) data.province = cleanText(province);
    if (data.name === "" || data.municipality === "" || data.province === "") {
      return res.status(400).json({ error: "Name, municipality and province cannot be empty" });
    }
    if (zipCode !== undefined) data.zipCode = zipCode;
    if (contactNumber !== undefined) {
      data.contactNumber = cleanPhone(contactNumber);
      if (!isPhone(data.contactNumber)) {
        return res.status(400).json({ error: "Enter a valid 11-digit contact number" });
      }
    }
    if (themeAccent !== undefined) data.themeAccent = themeAccent;
    if (hasCollectionRequests !== undefined)
      data.hasCollectionRequests = hasCollectionRequests;
    if (hasRedemptionManagement !== undefined)
      data.hasRedemptionManagement = hasRedemptionManagement;
    if (hasRewardInventory !== undefined)
      data.hasRewardInventory = hasRewardInventory;
    if (hasLeaderboard !== undefined) data.hasLeaderboard = hasLeaderboard;

    if (data.zipCode) {
      const existingZip = await prisma.barangay.findFirst({
        where: { zipCode: data.zipCode, id: { not: id } },
      });
      if (existingZip) {
        return res.status(400).json({
          error: "A barangay with this zip code is already registered",
        });
      }
    }

    if (data.contactNumber) {
      const existingContact = await prisma.barangay.findFirst({
        where: { contactNumber: data.contactNumber, id: { not: id } },
      });
      if (existingContact) {
        return res.status(400).json({
          error: "A barangay with this contact number is already registered",
        });
      }
    }

    await prisma.barangay.update({
      where: { id },
      data,
    });

    return res
      .status(200)
      .json({ message: "Barangay records updated successful" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getBarangayDetails = async (req, res) => {
  try {
    const { id } = req.params;

    const barangay = await prisma.barangay.findUnique({
      where: { id },
      select: {
        name: true,
        municipality: true,
        province: true,
        zipCode: true,
        contactNumber: true,
        themeAccent: true,
        hasCollectionRequests: true,
        hasRedemptionManagement: true,
        hasRewardInventory: true,
        hasLeaderboard: true,
        createdAt: true,
      },
    });

    if (!barangay) {
      return res.status(404).json({ error: "Barangay not found" });
    }

    return res
      .status(200)
      .json({ message: "Barangay details fetched successful", barangay });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const registerStaffAccount = async (req, res) => {
  try {
    let { username, password, firstName, lastName, middleName, phoneNumber, role } =
      req.body ?? {};
    const { id } = req.params;

    firstName = cleanName(firstName);
    lastName = cleanName(lastName);
    middleName = cleanMiddleName(middleName);
    phoneNumber = cleanPhone(phoneNumber);

    if (
      !username ||
      !password ||
      !firstName ||
      !middleName ||
      !lastName ||
      !phoneNumber ||
      !role
    ) {
      return res.status(400).json({ error: "Missing required field" });
    }

    if (!BARANGAY_ROLES.includes(role)) {
      return res.status(400).json({ error: "Invalid role" });
    }

    if (!isPhone(phoneNumber)) {
      return res.status(400).json({ error: "Enter a valid 11-digit phone number" });
    }

    const existingUsername = await prisma.user.findUnique({
      where: { username },
    });

    if (existingUsername) {
      return res.status(400).json({ error: "This username is already taken" });
    }

    const existingContact = await prisma.user.findUnique({
      where: { phoneNumber },
    });

    if (existingContact) {
      return res
        .status(400)
        .json({ error: "This contact number is already registered" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        username,
        passwordHash: hashedPassword,
        firstName,
        middleName,
        lastName,
        phoneNumber,
        role,
        barangayId: id,
      },
    });

    return res
      .status(201)
      .json({ message: "Staff account registered successful" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getStaffAccountsByBarangay = async (req, res) => {
  try {
    const { id } = req.params;

    const accounts = await prisma.user.findMany({
      where: { barangayId: id, role: { not: "RESIDENT" } },
      orderBy: { role: "asc" },
      select: {
        id: true,
        username: true,
        firstName: true,
        middleName: true,
        lastName: true,
        phoneNumber: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    return res
      .status(200)
      .json({
        message: "Barangay staff accounts fetched successful",
        accounts,
      });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateStaffStatus = async (req, res) => {
  try {
    const { id, staffId } = req.params;
    const { isActive } = req.body ?? {};

    if (typeof isActive !== "boolean") {
      return res.status(400).json({ error: "isActive must be true or false" });
    }

    // Only staff of this barangay can be changed, never a resident or another barangay's user
    const staff = await prisma.user.findFirst({
      where: { id: staffId, barangayId: id, role: { in: BARANGAY_ROLES } },
    });

    if (!staff) {
      return res.status(404).json({ error: "Staff account not found" });
    }

    await prisma.user.update({
      where: { id: staffId },
      data: { isActive },
    });

    return res
      .status(200)
      .json({ message: "Staff account status updated successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const createSitio = async (req, res) => {
  try {
    const name = cleanText(req.body?.name);
    const { id } = req.params;

    if (!name) {
      return res.status(400).json({ error: "Sitio name is required" });
    }

    const existingSitio = await prisma.sitio.findUnique({
      where: { barangayId_name: { barangayId: id, name } },
    });

    if (existingSitio) {
      return res
        .status(400)
        .json({ error: "This sitio already exists for this barangay" });
    }

    await prisma.sitio.create({
      data: {
        name,
        barangayId: id,
      },
    });

    return res.status(201).json({ message: "Sitio registered successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getSitios = async (req, res) => {
  try {
    const { id } = req.params;

    const sitios = await prisma.sitio.findMany({
      where: { barangayId: id },
      select: {
        id: true,
        name: true,
      },
    });

    return res
      .status(200)
      .json({ message: "Sitios fetched successfully", sitios });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const editSitios = async (req, res) => {
  try {
    const { id } = req.params;
    const name = cleanText(req.body?.name);

    if (!name) {
      return res.status(400).json({ error: "Sitio name is required" });
    }

    const sitio = await prisma.sitio.findUnique({ where: { id } });
    if (!sitio) {
      return res.status(404).json({ error: "Sitio not found" });
    }

    const existingSitio = await prisma.sitio.findFirst({
      where: { barangayId: sitio.barangayId, name, id: { not: id } },
    });

    if (existingSitio) {
      return res
        .status(400)
        .json({ error: "This sitio already exists for this barangay" });
    }

    await prisma.sitio.update({ where: { id }, data: { name } });

    return res.status(200).json({ message: "Sitio updated successfully" });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export {
  getBarangays,
  registerBarangay,
  editBarangay,
  getBarangayDetails,
  registerStaffAccount,
  getStaffAccountsByBarangay,
  updateStaffStatus,
  createSitio,
  getSitios,
  editSitios
};
