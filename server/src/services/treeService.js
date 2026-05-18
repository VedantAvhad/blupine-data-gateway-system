import pool from "../config/db.js";

export const getFullTree = async () => {
  try {

    // ================= FETCH ALL =================
    const [
      plantsRes, deviceTypesRes, makesRes, modelsRes, devicesRes, registersRes, pdtRes
    ] = await Promise.all([
      pool.query("SELECT * FROM plants"),
      pool.query("SELECT * FROM device_types"),
      pool.query("SELECT * FROM makes"),
      pool.query("SELECT * FROM models"),
      pool.query("SELECT * FROM devices"),
      pool.query("SELECT * FROM registers"),
      pool.query("SELECT * FROM plant_device_types")
    ]);

    const plants = plantsRes.rows;
    const deviceTypes = deviceTypesRes.rows;
    const makes = makesRes.rows;
    const models = modelsRes.rows;
    const devices = devicesRes.rows;
    const registers = registersRes.rows;
    const plantDeviceTypes = pdtRes.rows;
    // ================= MAPS =================
    const deviceTypeMap = {};
    const makeMap = {};
    const modelMap = {};
    const deviceMap = {};
    deviceTypes.forEach(dt => {
      deviceTypeMap[dt.id] = {
        ...dt,
        makes: []
      };
    });
    makes.forEach(m => {
      makeMap[m.id] = {
        ...m,
        models: []
      };
    });
    models.forEach(m => {
      modelMap[m.id] = {
        ...m,
        devices: [],
        registers: []
      };
    });
    devices.forEach(d => {
      deviceMap[d.id] = {
        ...d,
        registers: []
      };
    });
    // ================= DEVICES → MODELS =================
    devices.forEach(d => {
      if (modelMap[d.model_id]) {
        modelMap[d.model_id]
          .devices
          .push(deviceMap[d.id]);
      }
    });
    // ================= REGISTERS → DEVICES =================
    registers.forEach(r => {
      const model = modelMap[r.model_id];
      if (!model) return;
      model.registers.push(r);
      model.devices.forEach(d => {
        deviceMap[d.id]
          .registers
          .push(r);
      });
    });
    // ================= MODELS → MAKES =================
    models.forEach(m => {
      if (makeMap[m.make_id]) {
        makeMap[m.make_id]
          .models
          .push(modelMap[m.id]);
      }
    });
    // ================= MAKES → DEVICE TYPES =================
    makes.forEach(m => {
      if (deviceTypeMap[m.device_type_id]) {
        deviceTypeMap[m.device_type_id]
          .makes
          .push(makeMap[m.id]);
      }
    });
    // ================= PLANTS TREE =================
    return plants.map(plant => {

      const assignedDTIds = plantDeviceTypes
        .filter(p => p.plant_id === plant.id)
        .map(p => p.device_type_id);

      const plantDTs = assignedDTIds
        .map(dtId => {
          const dt = deviceTypeMap[dtId];
          if (!dt) return null;
          return {
            ...dt,
            makes: dt.makes.map(m => ({
              ...m,
              models: m.models.map(mo => ({
                ...mo,
                devices: mo.devices.filter(
                  d => d.plant_id === plant.id
                )
              }))
            }))
          };
        })
        .filter(Boolean);
      // ================= FLAT DEVICES =================
      const flatDevices = [];
      plantDTs.forEach(dt => {
        dt.makes.forEach(m => {
          m.models.forEach(mo => {
            mo.devices.forEach(d => {
              flatDevices.push(d);
            });
          });
        });
      });
      return {
        ...plant,
        deviceTypes: plantDTs,
        devices: flatDevices
      };
    });
  } catch (err) {
    console.error("Get Full Tree Error:", err.message);
    throw err;
  }
};