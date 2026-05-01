import * as service from "../services/modelService.js";

export const createModel = async (req, res) => {
  try {
    const { name, makeId } = req.body;

    if (!name || !makeId) {
      return res.status(400).json({ message: "Name and makeId required" });
    }

    const data = await service.createModel(name.trim(), makeId);

    res.status(201).json({ message: "Model created", data });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getModels = async (req, res) => {
  try {
    const data = await service.getModels(req.params.makeId);
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updateModel = async (req, res) => {
  try {
    const { name, makeId } = req.body;

    if (!name || !makeId) {
      return res.status(400).json({ message: "Name and makeId required" });
    }

    const data = await service.updateModel(
      req.params.id,
      name.trim(),
      makeId
    );

    if (!data) {
      return res.status(404).json({ message: "Model not found" });
    }

    res.json({ message: "Model updated", data });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deleteModel = async (req, res) => {
  try {
    const data = await service.deleteModel(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};