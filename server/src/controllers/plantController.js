import * as service from "../services/plantService.js";

const success = (res, message, data) =>
  res.json({ success: true, message, data });

const fail = (res, code, message) =>
  res.status(code).json({ success: false, message });

// ================= CREATE =================
export const createPlant = async (req, res) => {
  try {
    let { name, location } = req.body;
    name = name?.trim();
    location = location?.trim() || null;
    if (!name)
      return fail(res, 400, "Name required");

    const data = await service.createPlant(
      name,
      location
    );
    return success(res, "Plant created", data);
  } catch (err) {
    console.error("Create Plant Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= GET =================
export const getPlants = async (req, res) => {
  try {
    const data = await service.getPlants();
    return success(res, "Plants fetched", data);
  } catch (err) {
    console.error("Get Plants Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= UPDATE =================
export const updatePlant = async (req, res) => {
  try {
    if (isNaN(Number(req.params.id)))
      return fail(res, 400, "Invalid plant id");
    let { name, location } = req.body;
    name = name?.trim();
    location = location?.trim() || null;
    if (!name)
      return fail(res, 400, "Name required");
    const data = await service.updatePlant(
      req.params.id,
      name,
      location
    );
    if (!data)
      return fail(res, 404, "Plant not found");
    return success(res, "Plant updated", data);
  } catch (err) {
    console.error("Update Plant Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= DELETE =================
export const deletePlant = async (req, res) => {
  try {
    if (isNaN(Number(req.params.id)))
      return fail(res, 400, "Invalid plant id");
    const data = await service.deletePlant(req.params.id);
    return success(res, "Plant deleted", data);
  } catch (err) {
    console.error("Delete Plant Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};