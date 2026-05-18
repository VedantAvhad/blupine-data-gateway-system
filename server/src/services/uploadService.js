import ExcelJS from "exceljs";
import pool from "../config/db.js";

export const processExcel = async (
  fileBuffer,
  modelId
) => {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(fileBuffer);
  const sheet = workbook.worksheets[0];
  if (!sheet) {
    throw new Error("Invalid Excel file");
  }
  if (sheet.rowCount > 10000) {
    throw new Error("Excel file too large");
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // ================= HEADER MAPPING =================
    const headerRow = sheet.getRow(1);
    const headers = headerRow.values.map(h =>
      String(h || "")
        .trim()
        .toLowerCase()
    );
    const map = {
      item: headers.indexOf("item"),
      address: headers.indexOf("register address"),
      function_code: headers.indexOf("function code"),
      type: headers.indexOf("data type"),
      factor: headers.indexOf("factor"),
      unit: headers.indexOf("unit"),
      note: headers.indexOf("note")
    };

    // ================= BUILD BATCH =================
    const values = [];
    const params = [];
    let i = 1;
    sheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return;
      const get = index => row.getCell(index + 1).value;
      const item = get(map.item);
      const address = get(map.address);
      const function_code = get(map.function_code);
      const type = get(map.type);
      const factor = get(map.factor);
      const unit = get(map.unit);
      const note = get(map.note);
      if (
        !item || address === undefined || !type || function_code === undefined) {
        return;
      }
      const parsedAddress = Number(address);
      const parsedFunction = Number(function_code);
      if (
        isNaN(parsedAddress) ||
        isNaN(parsedFunction)
      ) {
        return;
      }
      values.push(`($${i++},$${i++},$${i++},$${i++},$${i++},$${i++},$${i++},$${i++})`);
      params.push(
        modelId,
        parsedAddress,
        parsedFunction,
        String(type).trim(),
        Number(factor) || 1,
        unit || null,
        String(item).trim(),
        note || null
      );
    });
    if (values.length === 0) {
      throw new Error(
        "No valid rows found in Excel"
      );
    }
    // ================= INSERT =================
    await client.query(
      `
      INSERT INTO registers (
        model_id,
        address,
        function_code,
        type,
        multiplier,
        unit,
        display_name,
        description
      )
      VALUES ${values.join(",")}
      ON CONFLICT (
        model_id,
        address
      )
      DO NOTHING
      `,
      params
    );
    await client.query("COMMIT");
    return {
      message: "Excel processed successfully",
      inserted: values.length
    };
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("Excel processing error:", err.message);
    throw err;
  } finally {
  client.release();
  }
};