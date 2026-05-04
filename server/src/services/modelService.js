import pool from "../config/db.js";

export const createModel = async (name, makeId) => {
  let result;
  try {
    result = await pool.query(
      "INSERT INTO models(name, make_id) VALUES($1,$2) RETURNING *",
      [name, makeId]
    );
  } catch (err) {
    console.error("❌ Error creating model:", err.message);
    throw err;
  }
  return result.rows[0];
};

export const getModels = async (makeId) => {
  let result;
  try {
    result = await pool.query(
      "SELECT * FROM models WHERE make_id=$1",
      [makeId]
    );
  } catch (err) {
    console.error("❌ Error fetching models:", err.message);
    throw err;
  }
  return result.rows;
};

export const updateModel = async (id, name, makeId) => {
  let result;
  try {
    result = await pool.query(
      "UPDATE models SET name=$1, make_id=$2 WHERE id=$3 RETURNING *",
      [name, makeId, id]
    );
  } catch (err) {
    console.error("❌ Error updating model:", err.message);
    throw err;
  }
  return result.rows[0];
};

export const deleteModel = async (id) => {
  let result;
  try {
    result = await pool.query("DELETE FROM models WHERE id=$1", [id]);
  } catch (err) {
    console.error("❌ Error deleting model:", err.message);
    throw err;
  }
  return { message: "Model deleted" };
};