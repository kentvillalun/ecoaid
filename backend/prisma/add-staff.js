import "dotenv/config";
import bcrypt from "bcryptjs";
import { randomBytes } from "node:crypto";
import readline from "node:readline/promises";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/index.js";
import {
  cleanMiddleName,
  cleanName,
  cleanPhone,
  isPhone,
} from "../src/utils/cleanInput.js";

// Adds barangay staff accounts one at a time, asking for what each account needs.
// Run from backend/:  node prisma/add-staff.js
// It writes to the database in DATABASE_URL (shown before anything is asked).

const ROLES = ["CAPTAIN", "SECRETARY", "TREASURER", "SK", "COLLECTOR"];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });

const ask = async (label) => (await rl.question(`${label}: `)).trim();

// asks again until the answer passes check(); check returns an error message or ""
const askUntil = async (label, check) => {
  while (true) {
    const answer = await ask(label);
    const error = check(answer);
    if (!error) return answer;
    console.log(`  ${error}`);
  }
};

const askYes = async (label) => (await ask(`${label} (y/n)`)).toLowerCase() === "y";

const pickBarangay = async () => {
  const barangays = await prisma.barangay.findMany({ orderBy: { name: "asc" } });
  if (barangays.length === 0) {
    console.log("No barangay is registered yet. Register it in the Super Admin portal first.");
    return null;
  }
  barangays.forEach((b, i) => console.log(`  ${i + 1}. ${b.name}, ${b.municipality}`));
  const number = await askUntil("Barangay number", (n) =>
    barangays[Number(n) - 1] ? "" : "Pick a number from the list",
  );
  return barangays[Number(number) - 1];
};

const pickRole = async () => {
  ROLES.forEach((role, i) => console.log(`  ${i + 1}. ${role}`));
  const number = await askUntil("Role number", (n) =>
    ROLES[Number(n) - 1] ? "" : "Pick a number from the list",
  );
  return ROLES[Number(number) - 1];
};

const addOne = async (barangay) => {
  const role = await pickRole();
  const firstName = cleanName(await askUntil("First name", (n) => (cleanName(n) ? "" : "Required")));
  const middleName = cleanMiddleName(await ask("Middle name (blank if none)")) || "NA";
  const lastName = cleanName(await askUntil("Last name", (n) => (cleanName(n) ? "" : "Required")));

  let phoneNumber = "";
  while (!phoneNumber) {
    const phone = cleanPhone(await ask("Phone number (09xxxxxxxxx)"));
    if (!isPhone(phone)) {
      console.log("  Enter a valid 11-digit phone number");
    } else if (await prisma.user.findUnique({ where: { phoneNumber: phone } })) {
      console.log("  This phone number is already registered");
    } else {
      phoneNumber = phone;
    }
  }

  let username = "";
  while (!username) {
    const name = await ask("Username");
    if (!name || name.includes(" ")) {
      console.log("  Required, no spaces");
    } else if (await prisma.user.findUnique({ where: { username: name } })) {
      console.log("  This username is already taken");
    } else {
      username = name;
    }
  }

  const typed = await askUntil("Password (blank = make one up, min 8)", (p) =>
    p === "" || p.length >= 8 ? "" : "At least 8 characters",
  );
  const password = typed || randomBytes(6).toString("base64url");

  console.log(`\n  ${firstName} ${middleName} ${lastName}, ${role} of ${barangay.name}`);
  console.log(`  Phone ${phoneNumber}, username ${username}`);
  if (!(await askYes("Create this account?"))) return null;

  await prisma.user.create({
    data: {
      username,
      passwordHash: await bcrypt.hash(password, 10),
      firstName,
      middleName,
      lastName,
      phoneNumber,
      role,
      barangayId: barangay.id,
    },
  });
  return { name: `${firstName} ${lastName}`, role, username, password };
};

const main = async () => {
  const host = new URL(process.env.DATABASE_URL).host;
  console.log(`Database: ${host}${new URL(process.env.DATABASE_URL).pathname}`);
  if (!(await askYes("Add staff accounts to this database?"))) return;

  const barangay = await pickBarangay();
  if (!barangay) return;

  const created = [];
  do {
    const account = await addOne(barangay);
    if (account) {
      created.push(account);
      console.log("  Created.\n");
    }
  } while (await askYes("Add another?"));

  if (created.length > 0) {
    console.log(`\nAccounts created for ${barangay.name} (passwords are shown only now):`);
    console.table(created);
  }
};

main()
  .catch((error) => console.error("Failed:", error.message))
  .finally(async () => {
    rl.close();
    await prisma.$disconnect();
  });
