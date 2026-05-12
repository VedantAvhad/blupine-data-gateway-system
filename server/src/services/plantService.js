import pool from "../config/db.js";

export const createPlant = async (name, location) => {

  try {
    const result = await pool.query(
      "INSERT INTO plants(name, location) VALUES($1,$2) RETURNING *",
      [name, location]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Error creating plant:", err.message);
    throw err;
  }
};

export const getPlants = async () => {
  try {
    const result = await pool.query("SELECT * FROM plants ORDER BY id DESC");
    return result.rows;
  } catch (err) {
    console.error("❌ Error fetching plants:", err.message);
    throw err;
  }
};

export const updatePlant = async (id, name, location) => {
  
  try {
    const result = await pool.query(
      "UPDATE plants SET name=$1, location=$2 WHERE id=$3 RETURNING *",
      [name, location, id]
    );
    return result.rows[0];
  } catch (err) {
    console.error("❌ Error updating plant:", err.message);
    throw err;
  }
};

export const deletePlant = async (id) => {
  
  try {
    const result = await pool.query("DELETE FROM plants WHERE id=$1 RETURNING *", [id]);
    return { message: "Plant deleted", plant: result.rows[0] };
  } catch (err) {
    console.error("❌ Error deleting plant:", err.message);
    throw err;
  }
};