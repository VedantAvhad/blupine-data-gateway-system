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
    console.error("Get Tree Error:", err.message);
    res.status(500).json({ success: false, message: "Internal server error" });
  }
};