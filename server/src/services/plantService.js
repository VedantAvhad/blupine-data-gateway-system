import pool from "../config/db.js";

export const createPlant = async (name, location) => {
  let result;
  try {
    result = await pool.query(
      "INSERT INTO plants(name, location) VALUES($1,$2) RETURNING *",
      [name, location]
    );
  } catch (err) {
    console.error("❌ Error creating plant:", err.message);
    throw err;
  }
  return result.rows[0];
};

export const getPlants = async () => {
  let result;
  try {
    result = await pool.query("SELECT * FROM plants ORDER BY id DESC");
  } catch (err) {
    console.error("❌ Error fetching plants:", err.message);
    throw err;
  }
  return result.rows;
};

export const updatePlant = async (id, name, location) => {
  let result;
  try {
    result = await pool.query(
      "UPDATE plants SET name=$1, location=$2 WHERE id=$3 RETURNING *",
      [name, location, id]
    );
  } catch (err) {
    console.error("❌ Error updating plant:", err.message);
    throw err;
  }
  return result.rows[0];
};

export const deletePlant = async (id) => {
  let result;
  try {
    result = await pool.query("DELETE FROM plants WHERE id=$1", [id]);
  } catch (err) {
    console.error("❌ Error deleting plant:", err.message);
    throw err;
  }
  return { message: "Plant deleted" };
};