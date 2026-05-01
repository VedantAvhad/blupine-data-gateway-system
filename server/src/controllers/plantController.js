import * as service from "../services/plantService.js";

export const createPlant = async (req, res) => {
  try {
    const { name, location } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Name required" });
    }

    const data = await service.createPlant(name.trim(), location || null);

    res.status(201).json({ message: "Plant created", data });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const getPlants = async (req, res) => {
  try {
    const data = await service.getPlants();
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const updatePlant = async (req, res) => {
  try {
    const { name, location } = req.body;

    if (!name) {
      return res.status(400).json({ message: "Name required" });
    }

    const data = await service.updatePlant(
      req.params.id,
      name.trim(),
      location
    );

    if (!data) {
      return res.status(404).json({ message: "Plant not found" });
    }

    res.json({ message: "Plant updated", data });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

export const deletePlant = async (req, res) => {
  try {
    const data = await service.deletePlant(req.params.id);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};