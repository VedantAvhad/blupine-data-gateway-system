import pool from "../config/db.js";

export const createPlant = async (name, location) => {
  const result = await pool.query(
    "INSERT INTO plants(name, location) VALUES($1,$2) RETURNING *",
    [name, location]
  );
  return result.rows[0];
};

export const getPlants = async () => {
  const result = await pool.query("SELECT * FROM plants ORDER BY id DESC");
  return result.rows;
};

export const updatePlant = async (id, name, location) => {
  const result = await pool.query(
    "UPDATE plants SET name=$1, location=$2 WHERE id=$3 RETURNING *",
    [name, location, id]
  );
  return result.rows[0];
};

export const deletePlant = async (id) => {
  await pool.query("DELETE FROM plants WHERE id=$1", [id]);
  return { message: "Plant deleted" };
};