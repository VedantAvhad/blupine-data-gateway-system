import * as service from "../services/treeService.js";

export const getTree = async (req, res) => {
  try {
    const data = await service.getFullTree();

    res.json({
      success: true,
      message: "Tree fetched",
      data
    });

  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};