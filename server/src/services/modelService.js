import pool from "../config/db.js";

export const createModel = async (name, makeId) => {
  const result = await pool.query(
    "INSERT INTO models(name, make_id) VALUES($1,$2) RETURNING *",
    [name, makeId]
  );
  return result.rows[0];
};

export const getModels = async (makeId) => {
  const result = await pool.query(
    "SELECT * FROM models WHERE make_id=$1",
    [makeId]
  );
  return result.rows;
};

export const updateModel = async (id, name, makeId) => {
  const result = await pool.query(
    "UPDATE models SET name=$1, make_id=$2 WHERE id=$3 RETURNING *",
    [name, makeId, id]
  );
  return result.rows[0];
};

export const deleteModel = async (id) => {
  await pool.query("DELETE FROM models WHERE id=$1", [id]);
  return { message: "Model deleted" };
};