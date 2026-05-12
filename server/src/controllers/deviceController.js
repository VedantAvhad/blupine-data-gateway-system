// controllers/deviceController.js

import * as service from "../services/deviceService.js";

const isValidIP = (ip) => {
  if (!ip || typeof ip !== "string") return false;

  return /^(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)(\.(25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)){3}$/.test(ip.trim());
};

const success = (res, message, data) =>
  res.json({ success: true, message, data });

const fail = (res, code, message) =>
  res.status(code).json({ success: false, message });

const validateDevice = ({
  name,
  modelId,
  plantId,
  ip,
  port,
  slaveId
}) => {

  if (
    !name ||
    !modelId ||
    !plantId ||
    !ip ||
    slaveId === undefined
  ) {
    return "Missing required fields";
  }

  if (!isValidIP(ip)) {
    return "Invalid IP address";
  }

  if (port < 1 || port > 65535) {
    return "Port must be between 1-65535";
  }

  if (slaveId < 1 || slaveId > 255) {
    return "Slave ID must be between 1-255";
  }

  return null;
};

// ================= CREATE =================
export const createDevice = async (req, res) => {
  try {

    let {
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId,
      protocol
    } = req.body;

    name = name?.trim();
    ip = ip?.trim();

    port = Number(port || 502);
    slaveId = Number(slaveId);
    protocol = protocol || "MODBUS_TCP";

    const error = validateDevice({
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId
    });

    if (error) {
      return fail(res, 400, error);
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

    return success(
      res,
      "Device created successfully",
      data
    );

  } catch (err) {

    if (err.code === "23505") {
      return fail(
        res,
        400,
        "Device already exists (IP + Port + Slave ID)"
      );
    }

    console.error(
      "Create Device Error:",
      err.message
    );

    return fail(res, 500, "Internal server error");
  }
};

// ================= GET =================
export const getDevices = async (req, res) => {
  try {

    const data = await service.getDevices();

    return success(res, "Devices fetched", data);

  } catch (err) {

    console.error(
      "Get Devices Error:",
      err.message
    );

    return fail(res, 500, "Internal server error");
  }
};

// ================= UPDATE =================
export const updateDevice = async (req, res) => {
  try {

    if (isNaN(Number(req.params.id))) {
      return fail(res, 400, "Invalid device id");
    }

    let {
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId,
      protocol
    } = req.body;

    name = name?.trim();
    ip = ip?.trim();

    port = Number(port || 502);
    slaveId = Number(slaveId);
    protocol = protocol || "MODBUS_TCP";

    const error = validateDevice({
      name,
      modelId,
      plantId,
      ip,
      port,
      slaveId
    });

    if (error) {
      return fail(res, 400, error);
    }

    const data = await service.updateDevice(
      req.params.id,
      {
        name,
        modelId,
        plantId,
        ip,
        port,
        slaveId,
        protocol
      }
    );

    if (!data) {
      return fail(res, 404, "Device not found");
    }

    return success(
      res,
      "Device updated successfully",
      data
    );

  } catch (err) {

    if (err.code === "23505") {
      return fail(
        res,
        400,
        "Duplicate device (IP + Port + Slave ID)"
      );
    }

    console.error(
      "Update Device Error:",
      err.message
    );

    return fail(res, 500, "Internal server error");
  }
};

// ================= DELETE =================
export const deleteDevice = async (req, res) => {
  try {

    if (isNaN(Number(req.params.id))) {
      return fail(res, 400, "Invalid device id");
    }

    const data = await service.deleteDevice(req.params.id);

    return success(res, "Device deleted", data);

  } catch (err) {

    console.error(
      "Delete Device Error:",
      err.message
    );

    return fail(res, 500, "Internal server error");
  }
};

// ================= POLLER CONFIG =================
export const getPollerConfig = async (req, res) => {
  try {

    const data = await service.getPollerConfig();

    res.json({ success: true, data });

  } catch (err) {

    console.error(
      "Get Poller Config Error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};

// ================= DEVICE HEALTH =================
export const getDeviceHealth = async (req, res) => {
  try {

    const data = await service.getDeviceHealth();

    res.json({ success: true, data });

  } catch (err) {

    console.error(
      "Get Device Health Error:",
      err.message
    );

    res.status(500).json({
      success: false,
      message: "Internal server error"
    });
  }
};