// controllers/deviceController.js

import * as service from "../services/deviceService.js";

// 🔥 improved IP validation (trim + strict)
const isValidIP = (ip) => {
  if (!ip || typeof ip !== "string") return false;
  ip = ip.trim();

  return /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(ip);
};

// 🔥 normalize response
const success = (res, message, data) =>
  res.json({ success: true, message, data });

const fail = (res, code, message) =>
  res.status(code).json({ success: false, message });


// ================= CREATE =================
export const createDevice = async (req, res) => {
  try {
    let { name, modelId, plantId, ip, port, slaveId, protocol } = req.body;

    // 🔥 trim inputs
    name = name?.trim();
    ip = ip?.trim();

    if (!name || !modelId || !plantId || !ip || !slaveId) {
      return fail(res, 400, "Missing required fields");
    }

    if (!isValidIP(ip)) {
      return fail(res, 400, "Invalid IP address");
    }

    // 🔥 normalize defaults
    port = port || 502;
    protocol = protocol || "MODBUS_TCP";

    // 🔥 strict validation (aligned with DB)
    if (port < 1 || port > 65535) {
      return fail(res, 400, "Port must be between 1–65535");
    }

    if (slaveId < 1 || slaveId > 255) {
      return fail(res, 400, "Slave ID must be between 1–255");
    }

    const data = await service.createDevice({
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId,
      protocol
    });

    return res.status(201).json({
      success: true,
      message: "Device created successfully",
      data
    });

  } catch (err) {
    // 🔥 handle DB unique constraint
    if (err.code === "23505") {
      return fail(res, 400, "Device already exists (IP + Port + Slave ID)");
    }

    console.error("Create Device Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};


// ================= GET =================
export const getDevices = async (req, res) => {
  try {
    const data = await service.getDevices();

    return success(res, "Devices fetched", data);

  } catch (err) {
    console.error("Get Devices Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};


// ================= UPDATE =================
export const updateDevice = async (req, res) => {
  try {
    let { name, modelId, plantId, ip, port, slaveId, protocol } = req.body;

    name = name?.trim();
    ip = ip?.trim();

    if (!name || !modelId || !plantId || !ip || !slaveId) {
      return fail(res, 400, "Missing required fields");
    }

    if (!isValidIP(ip)) {
      return fail(res, 400, "Invalid IP address");
    }

    port = port || 502;
    protocol = protocol || "MODBUS_TCP";

    if (port < 1 || port > 65535) {
      return fail(res, 400, "Port must be between 1–65535");
    }

    if (slaveId < 1 || slaveId > 255) {
      return fail(res, 400, "Slave ID must be between 1–255");
    }

    const data = await service.updateDevice(req.params.id, {
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId,
      protocol
    });

    if (!data) {
      return fail(res, 404, "Device not found");
    }

    return success(res, "Device updated successfully", data);

  } catch (err) {
    if (err.code === "23505") {
      return fail(res, 400, "Duplicate device (IP + Port + Slave ID)");
    }

    console.error("Update Device Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};


// ================= DELETE =================
export const deleteDevice = async (req, res) => {
  try {
    const data = await service.deleteDevice(req.params.id);

    return success(res, "Device deleted", data);

  } catch (err) {
    console.error("Delete Device Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};


export const getPollerConfig = async (req, res) => {
  try {
    const data = await service.getPollerConfig();

    res.json({
      success: true,
      data
    });

  } catch (err) {
    console.error("Get Poller Config Error:", err.message);
    res.status(500).json({ message: err.message });
  }
};

export const getDeviceHealth = async (req, res) => {

  try {

    const data =
      await service.getDeviceHealth();

    res.json({
      success: true,
      data
    });

  } catch (err) {

    console.error(
      "Get Device Health Error:",
      err.message
    );

    res.status(500).json({
      message: err.message
    });

  }

};