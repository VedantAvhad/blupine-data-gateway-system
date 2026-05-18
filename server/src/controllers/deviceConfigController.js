import * as service from "../services/deviceConfigService.js";

const validTypes = ["U16", "S16", "U32", "S32"];

// Common error handler
const handleError = (res, err) => {
  console.error(err.message);
  if (err.code === "23505") {
    return res.status(400).json({ error: "Duplicate entry" });
  }
  res.status(500).json({ error: err.message });
};



// ================= DEVICE TYPE =================

export const createDeviceType = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Name is required" });
    }

    const data = await service.createDeviceType(name.trim());
    res.status(201).json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const getDeviceTypes = async (req, res) => {
  try {
    const data = await service.getDeviceTypes();
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const updateDeviceType = async (req, res) => {
  try {
    const { name } = req.body;

    if (!name || name.trim() === "") {
      return res.status(400).json({ error: "Name is required" });
    }

    const data = await service.updateDeviceType(req.params.id, name.trim());

    if (!data) {
      return res.status(404).json({ error: "Device type not found" });
    }

    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const deleteDeviceType = async (req, res) => {
  try {
    const data = await service.deleteDeviceType(req.params.id);
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const assignDeviceType = async (req, res) => {
  try {
    const { plantId, deviceTypeId } = req.body;

    if (!plantId || !deviceTypeId) {
      return res.status(400).json({ error: "plantId and deviceTypeId required" });
    }

    const data = await service.assignDeviceTypeToPlant(
      plantId,
      deviceTypeId
    );

    res.json({ message: "Assigned successfully", data });

  } catch (err) {
    handleError(res, err);
  }
};

// ================= MAKE =================

export const createMake = async (req, res) => {
  try {
    const { name, deviceTypeId } = req.body;

    if (!name || !deviceTypeId) {
      return res.status(400).json({ error: "Name and deviceTypeId required" });
    }

    const data = await service.createMake(name.trim(), deviceTypeId);
    res.status(201).json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const getMakes = async (req, res) => {
  try {
    const { deviceTypeId } = req.params;

    const data = await service.getMakes(deviceTypeId);
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const updateMake = async (req, res) => {
  try {
    const { name, deviceTypeId } = req.body;

    if (!name || !deviceTypeId) {
      return res.status(400).json({ error: "Name and deviceTypeId required" });
    }

    const data = await service.updateMake(
      req.params.id,
      name.trim(),
      deviceTypeId
    );

    if (!data) {
      return res.status(404).json({ error: "Make not found" });
    }

    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const deleteMake = async (req, res) => {
  try {
    const data = await service.deleteMake(req.params.id);
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};



// ================= REGISTER =================

export const createRegister = async (req, res) => {
  try {
    const {
      modelId,
      address,
      function_code,
      type,
      multiplier
    } = req.body;

    if (!modelId  || address === undefined || !function_code || !type) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (isNaN(address)) {
      return res.status(400).json({ error: "Address must be number" });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: "Invalid type" });
    }

    const data = await service.createRegister(req.body);
    res.status(201).json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const getRegisters = async (req, res) => {
  try {
    const data = await service.getRegisters(req.params.modelId);
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const updateRegister = async (req, res) => {
  try {
    const {
      address,
      function_code,
      type
    } = req.body;

    if (address === undefined || !function_code || !type) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    if (isNaN(address)) {
      return res.status(400).json({ error: "Address must be number" });
    }

    if (!validTypes.includes(type)) {
      return res.status(400).json({ error: "Invalid type" });
    }

    const data = await service.updateRegister(req.params.id, req.body);

    if (!data) {
      return res.status(404).json({ error: "Register not found" });
    }

    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};

export const deleteRegister = async (req, res) => {
  try {
    const data = await service.deleteRegister(req.params.id);
    res.json(data);
  } catch (err) {
    handleError(res, err);
  }
};