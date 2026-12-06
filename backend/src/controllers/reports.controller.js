import ExcelJS from "exceljs";

import {
  getCollectionIntakeReport,
  getMrfInventoryReport,
  getProgramBudgetReport,
  getProgramFundsReport,
  getRedemptionReport,
  getReportMaterials,
  getReportPrograms,
  getRewardReleaseReport,
  getRewardStockReport,
  isValidReportDate,
  toManilaDay,
} from "../utils/reportHelpers.js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// An empty id means "no filter"; anything else must be a real UUID, otherwise
// Prisma throws and the request ends as a 500.
const isBadId = (id) => Boolean(id) && !UUID_REGEX.test(id);

// Reward Stock is a snapshot of right now, every other report needs dates
const DATED_TYPES = [
  "mrf-inventory",
  "collection-intake",
  "redemption",
  "reward-releases",
  "program-funds",
  "program-budgets",
];
const REPORT_TYPES = [...DATED_TYPES, "reward-stock"];

const filterReports = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { startDate, endDate, type, programId, materialId } = req.query;

    if (!REPORT_TYPES.includes(type)) {
      return res.status(400).json({ error: "Invalid type" });
    }

    if (DATED_TYPES.includes(type)) {
      if (!startDate || !endDate) {
        return res.status(400).json({ error: "Missing required parameters" });
      }

      if (!isValidReportDate(startDate) || !isValidReportDate(endDate)) {
        return res.status(400).json({ error: "Invalid date" });
      }
    }

    if (isBadId(programId) || isBadId(materialId)) {
      return res.status(400).json({ error: "Invalid id" });
    }

    let report;

    switch (type) {
      case "mrf-inventory":
        report = await getMrfInventoryReport(barangayId, startDate, endDate, materialId);
        break;
      case "collection-intake":
        report = await getCollectionIntakeReport(barangayId, startDate, endDate);
        break;
      case "redemption":
        report = await getRedemptionReport(barangayId, startDate, endDate, programId);
        break;
      case "reward-releases":
        report = await getRewardReleaseReport(barangayId, startDate, endDate, programId);
        break;
      case "reward-stock":
        report = await getRewardStockReport(barangayId, programId);
        break;
      case "program-funds":
        report = await getProgramFundsReport(barangayId, startDate, endDate);
        break;
      case "program-budgets":
        report = await getProgramBudgetReport(barangayId, startDate, endDate);
        break;
    }

    return res.status(200).json({
      message: "Fetch report successful",
      rows: report.rows,
      totals: report.totals,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const listReportMaterials = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { materials } = await getReportMaterials(barangayId);

    return res.status(200).json({
      message: "Fetch report materials successful",
      materials,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const listReportPrograms = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const { programs } = await getReportPrograms(barangayId);

    return res.status(200).json({
      message: "Fetch report programs successful",
      programs,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

// ---- Excel helpers ----

const MONEY_FORMAT = '"₱"#,##0.00';
const SIGNED_MONEY_FORMAT = '"₱"#,##0.00;-"₱"#,##0.00';
const POINTS_FORMAT = '#,##0.00 "pts"';
const KG_FORMAT = "#,##0.00";
const PIECE_FORMAT = "#,##0";

const THIN_BORDER = {
  top: { style: "thin" },
  left: { style: "thin" },
  bottom: { style: "thin" },
  right: { style: "thin" },
};

const UNIT_LABELS = { KG: "kg", GRAMS: "g", LBS: "lbs", PIECE: "pcs" };
const unitLabel = (unit) => UNIT_LABELS[unit] ?? unit;
const qtyFormat = (unit) => (unit === "PIECE" ? PIECE_FORMAT : KG_FORMAT);
const qtyText = (quantity, unit) =>
  `${unit === "PIECE" ? Math.round(quantity) : quantity.toFixed(2)} ${unitLabel(unit)}`;

const toLabel = (value) =>
  value.charAt(0) + value.slice(1).toLowerCase().replaceAll("_", " ");

// Title in row 1, headers in row 3, column widths from the header list.
// columns: [{ header, width }]
const startSheet = (workbook, sheetName, title, columns) => {
  const sheet = workbook.addWorksheet(sheetName);
  const lastColumn = String.fromCharCode(64 + columns.length);

  sheet.addRow([title]);
  sheet.mergeCells(`A1:${lastColumn}1`);
  sheet.getRow(1).font = { bold: true, size: 14 };
  sheet.addRow([]);

  const headerRow = sheet.addRow(columns.map((c) => c.header));
  headerRow.font = { bold: true, size: 11 };
  headerRow.eachCell((cell) => {
    cell.border = THIN_BORDER;
  });

  columns.forEach((c, i) => {
    sheet.getColumn(i + 1).width = c.width;
  });

  sheet.pageSetup.fitToPage = true;
  sheet.pageSetup.orientation = "landscape";

  return sheet;
};

// formats: { [columnNumber]: numFmt }. Multi-line cells wrap.
const addDataRow = (sheet, values, formats = {}, bold = false) => {
  const row = sheet.addRow(values);

  Object.entries(formats).forEach(([column, numFmt]) => {
    row.getCell(Number(column)).numFmt = numFmt;
  });

  row.eachCell({ includeEmpty: true }, (cell) => {
    cell.border = THIN_BORDER;
    cell.alignment = { wrapText: true, vertical: "top" };
  });

  if (bold) row.font = { bold: true };

  return row;
};

const rangeTitle = (name, { startDate, endDate }) =>
  `${name} (${startDate} to ${endDate})`;

// ---- Sheets ----

const addMrfSheet = (workbook, filters, { rows }) => {
  const sheet = startSheet(
    workbook,
    "Material Inventory Report",
    rangeTitle("Material Recycling Facility Inventory Report", filters),
    [
      { header: "Date", width: 14 },
      { header: "Material", width: 28 },
      { header: "Category", width: 18 },
      { header: "Unit", width: 8 },
      { header: "Opening", width: 14 },
      { header: "In", width: 14 },
      { header: "Out", width: 14 },
      { header: "Closing", width: 14 },
    ],
  );

  rows.forEach((row) => {
    const format = qtyFormat(row.unit);
    addDataRow(
      sheet,
      [
        row.date,
        row.material,
        row.category,
        unitLabel(row.unit),
        row.opening,
        row.quantityIn,
        row.quantityOut,
        row.closing,
      ],
      { 5: format, 6: format, 7: format, 8: format },
    );
  });
};

const addCollectionSheet = (workbook, filters, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Collection Intake Report",
    rangeTitle("Collection & Intake Report", filters),
    [
      { header: "Date", width: 14 },
      { header: "Resident", width: 26 },
      { header: "Registered", width: 12 },
      { header: "Sitio", width: 14 },
      { header: "Channel", width: 16 },
      { header: "Collector", width: 24 },
      { header: "Materials", width: 26 },
      { header: "Quantity", width: 14 },
      { header: "Category", width: 18 },
    ],
  );

  rows.forEach((row) => {
    addDataRow(sheet, [
      row.date,
      row.residentName,
      row.isRegistered ? "Yes" : "No",
      row.sitio ?? "—",
      row.channel,
      row.collector ?? "—",
      row.materials.map((m) => m.name).join("\n"),
      row.materials.map((m) => qtyText(m.quantity, m.unit)).join("\n"),
      row.materials.map((m) => m.category).join("\n"),
    ]);
  });

  addDataRow(
    sheet,
    [
      "Total",
      `${totals.records} records`,
      "",
      "",
      "",
      "",
      "",
      `${totals.weightKg.toFixed(2)} kg\n${Math.round(totals.pieces)} pcs`,
      "",
    ],
    {},
    true,
  );
};

const addRedemptionSheet = (workbook, filters, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Redemptions Report",
    rangeTitle("Redemptions Report", filters),
    [
      { header: "Date", width: 14 },
      { header: "Resident", width: 26 },
      { header: "Program", width: 26 },
      { header: "Materials", width: 26 },
      { header: "Quantity", width: 14 },
      { header: "Earned", width: 16 },
      { header: "Collector", width: 24 },
    ],
  );

  rows.forEach((row) => {
    addDataRow(
      sheet,
      [
        row.date,
        row.residentName,
        row.programName,
        row.materials.map((m) => m.name).join("\n"),
        row.materials.map((m) => qtyText(m.amount, m.unit)).join("\n"),
        row.earned,
        row.collectorName,
      ],
      { 6: row.isCashMode ? MONEY_FORMAT : POINTS_FORMAT },
    );
  });

  addDataRow(
    sheet,
    ["Total", `${totals.transactions} transactions`, "", "", "Points earned", totals.pointsEarned, ""],
    { 6: POINTS_FORMAT },
    true,
  );
  addDataRow(
    sheet,
    ["", "", "", "", "Cash paid out", totals.cashPaid, ""],
    { 6: MONEY_FORMAT },
    true,
  );
};

const addRewardReleaseSheet = (workbook, filters, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Rewards Released Report",
    rangeTitle("Rewards Released Report", filters),
    [
      { header: "Date", width: 14 },
      { header: "Resident", width: 26 },
      { header: "Beneficiary", width: 26 },
      { header: "Program", width: 26 },
      { header: "Reward", width: 24 },
      { header: "Qty", width: 8 },
      { header: "Points Spent", width: 16 },
      { header: "Released By", width: 28 },
    ],
  );

  rows.forEach((row) => {
    addDataRow(
      sheet,
      [
        row.date,
        row.residentName,
        row.beneficiaryName ?? "—",
        row.programName,
        row.rewardName,
        row.quantity,
        row.pointsSpent,
        `${row.releasedBy} (${toLabel(row.releasedByRole)})`,
      ],
      { 6: PIECE_FORMAT, 7: POINTS_FORMAT },
    );
  });

  addDataRow(
    sheet,
    ["Total", `${totals.releases} releases`, "", "", "", totals.itemsReleased, totals.pointsSpent, ""],
    { 6: PIECE_FORMAT, 7: POINTS_FORMAT },
    true,
  );
  addDataRow(
    sheet,
    ["", "Unspent points (as of today)", "", "", "", "", totals.unspentPoints, ""],
    { 7: POINTS_FORMAT },
    true,
  );
};

const addRewardStockSheet = (workbook, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Reward Stock Report",
    `Reward Stock Report (as of ${toManilaDay(new Date())})`,
    [
      { header: "Reward", width: 26 },
      { header: "Program", width: 26 },
      { header: "Category", width: 18 },
      { header: "Point Cost", width: 14 },
      { header: "Added", width: 10 },
      { header: "Released", width: 10 },
      { header: "Available", width: 10 },
    ],
  );

  rows.forEach((row) => {
    addDataRow(
      sheet,
      [
        row.rewardName,
        row.programName,
        toLabel(row.category),
        row.pointCost,
        row.quantity,
        row.released,
        row.available,
      ],
      { 4: POINTS_FORMAT, 5: PIECE_FORMAT, 6: PIECE_FORMAT, 7: PIECE_FORMAT },
    );
  });

  addDataRow(
    sheet,
    ["Total", `${totals.items} items`, "", "", totals.quantity, totals.released, totals.available],
    { 5: PIECE_FORMAT, 6: PIECE_FORMAT, 7: PIECE_FORMAT },
    true,
  );
};

const addFundsSheet = (workbook, filters, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Program Funds Report",
    rangeTitle("Program Funds Report", filters),
    [
      { header: "Date", width: 14 },
      { header: "Type", width: 10 },
      { header: "Name", width: 22 },
      { header: "Description", width: 30 },
      { header: "Program", width: 26 },
      { header: "Materials Sold", width: 34 },
      { header: "Amount", width: 16 },
      { header: "Performed By", width: 28 },
    ],
  );

  rows.forEach((row) => {
    addDataRow(
      sheet,
      [
        row.date,
        row.type === "income" ? "Income" : "Expense",
        row.name,
        row.description,
        row.program,
        row.materials
          .map((m) => `${m.name} ${qtyText(m.quantity, m.unit)} @ ₱${m.cost.toFixed(2)}`)
          .join("\n") || "—",
        row.type === "income" ? row.amount : -row.amount,
        row.performedByRole
          ? `${row.performedBy} (${toLabel(row.performedByRole)})`
          : row.performedBy,
      ],
      { 7: SIGNED_MONEY_FORMAT },
    );
  });

  sheet.addRow([]);

  [
    ["Opening balance", totals.openingBalance],
    ["Total income", totals.totalIncome],
    ["Total expenses", -totals.totalExpense],
    ["Net", totals.net],
    ["Closing balance", totals.closingBalance],
  ].forEach(([label, amount]) => {
    addDataRow(sheet, [label, "", "", "", "", "", amount, ""], { 7: SIGNED_MONEY_FORMAT }, true);
  });
};

const addBudgetSheet = (workbook, filters, { rows, totals }) => {
  const sheet = startSheet(
    workbook,
    "Program Budgets Report",
    rangeTitle("Program Budgets Report", filters),
    [
      { header: "Program", width: 28 },
      { header: "Status", width: 10 },
      { header: "Budget", width: 16 },
      { header: "Spent This Period", width: 18 },
      { header: "Spent To Date", width: 16 },
      { header: "Remaining", width: 16 },
    ],
  );

  const moneyColumns = {
    3: MONEY_FORMAT,
    4: MONEY_FORMAT,
    5: MONEY_FORMAT,
    6: SIGNED_MONEY_FORMAT,
  };

  rows.forEach((row) => {
    addDataRow(
      sheet,
      [
        row.programName,
        row.isActive ? "Active" : "Inactive",
        row.budget,
        row.spentInPeriod,
        row.spentToDate,
        row.remaining,
      ],
      moneyColumns,
    );
  });

  addDataRow(
    sheet,
    ["Total", "", totals.budget, totals.spentInPeriod, totals.spentToDate, totals.remaining],
    moneyColumns,
    true,
  );
};

// Body keys a page can send, in sheet order. reward stock has no dates.
const EXPORT_SECTIONS = [
  "mrfInventory",
  "collectionIntake",
  "redemption",
  "rewardReleases",
  "rewardStock",
  "programFunds",
  "programBudgets",
];

const exportReports = async (req, res) => {
  try {
    const { barangayId } = req.user;
    const body = req.body ?? {};

    // A section is exported only if the request includes it, so one report
    // page can export just its own sheet.
    const wanted = EXPORT_SECTIONS.filter((key) => Boolean(body[key]));

    if (wanted.length === 0) {
      return res.status(400).json({ error: "No report section requested" });
    }

    const hasBadDates = wanted.some(
      (key) =>
        key !== "rewardStock" &&
        (!isValidReportDate(body[key].startDate) ||
          !isValidReportDate(body[key].endDate)),
    );

    if (hasBadDates) {
      return res.status(400).json({ error: "Missing or invalid dates" });
    }

    if (wanted.some((key) => isBadId(body[key].programId) || isBadId(body[key].materialId))) {
      return res.status(400).json({ error: "Invalid id" });
    }

    const workbook = new ExcelJS.Workbook();

    // one at a time, so the sheets come out in EXPORT_SECTIONS order
    for (const key of wanted) {
      const { startDate, endDate, programId, materialId } = body[key];
      const filters = { startDate, endDate };

      switch (key) {
        case "mrfInventory":
          addMrfSheet(workbook, filters, await getMrfInventoryReport(barangayId, startDate, endDate, materialId));
          break;
        case "collectionIntake":
          addCollectionSheet(workbook, filters, await getCollectionIntakeReport(barangayId, startDate, endDate));
          break;
        case "redemption":
          addRedemptionSheet(workbook, filters, await getRedemptionReport(barangayId, startDate, endDate, programId));
          break;
        case "rewardReleases":
          addRewardReleaseSheet(workbook, filters, await getRewardReleaseReport(barangayId, startDate, endDate, programId));
          break;
        case "rewardStock":
          addRewardStockSheet(workbook, await getRewardStockReport(barangayId, programId));
          break;
        case "programFunds":
          addFundsSheet(workbook, filters, await getProgramFundsReport(barangayId, startDate, endDate));
          break;
        case "programBudgets":
          addBudgetSheet(workbook, filters, await getProgramBudgetReport(barangayId, startDate, endDate));
          break;
      }
    }

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="reports-export.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

export { filterReports, exportReports, listReportMaterials, listReportPrograms };
