import pool from "../config/db.js";

export const createModel = async (name, makeId) => {

  try {
    const result = await pool.query(
      "INSERT INTO models(name, make_id) VALUES($1,$2) RETURNING *",
      [name, makeId]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Error creating model:", err.message);
    throw err;
  }
};

export const getModels = async (makeId) => {

  try {
    const result = await pool.query(
      "SELECT * FROM models WHERE make_id=$1",
      [makeId]
    );
    return result.rows;
  } catch (err) {
    console.error("❌ Error fetching models:", err.message);
    throw err;
  }

};

export const updateModel = async (id, name, makeId) => {

  try {
    const result = await pool.query(
      "UPDATE models SET name=$1, make_id=$2 WHERE id=$3 RETURNING *",
      [name, makeId, id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Error updating model:", err.message);
    throw err;
  }
};

export const deleteModel = async (id) => {

  try {
    const result = await pool.query("DELETE FROM models WHERE id=$1 RETURNING *", [id]);
    return { message: "Model deleted", model: result.rows[0] };
  } catch (err) {
    console.error("❌ Error deleting model:", err.message);
    throw err;
  }
};