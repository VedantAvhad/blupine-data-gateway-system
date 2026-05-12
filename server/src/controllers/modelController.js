import * as service from "../services/modelService.js";

const success = (res, message, data) =>
  res.json({ success: true, message, data });

const fail = (res, code, message) =>
  res.status(code).json({ success: false, message });

// ================= CREATE =================
export const createModel = async (req, res) => {
  try {

    let { name, makeId } = req.body;
    name = name?.trim();
    if (!name || !makeId)
      return fail(res, 400, "Name and makeId required");
    const data = await service.createModel(name, makeId);
    return success(res, "Model created", data);
  } catch (err) {
    console.error("Create Model Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= GET =================
export const getModels = async (req, res) => {
  try {
    if (isNaN(Number(req.params.makeId)))
      return fail(res, 400, "Invalid make id");
    const data = await service.getModels(req.params.makeId);
    return success(res, "Models fetched", data);
  } catch (err) {
    console.error("Get Models Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= UPDATE =================
export const updateModel = async (req, res) => {
  try {
    if (isNaN(Number(req.params.id)))
      return fail(res, 400, "Invalid model id");
    let { name, makeId } = req.body;
    name = name?.trim();
    if (!name || !makeId)
      return fail(res, 400, "Name and makeId required");
    const data = await service.updateModel(
      req.params.id,
      name,
      makeId
    );
    if (!data)
      return fail(res, 404, "Model not found");
    return success(res, "Model updated", data);
  } catch (err) {
    console.error("Update Model Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};

// ================= DELETE =================
export const deleteModel = async (req, res) => {
  try {
    if (isNaN(Number(req.params.id)))
      return fail(res, 400, "Invalid model id");
    const data = await service.deleteModel(req.params.id);
    return success(res, "Model deleted", data);
  } catch (err) {
    console.error("Delete Model Error:", err.message);
    return fail(res, 500, "Internal server error");
  }
};