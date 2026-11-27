const mongoose = require("mongoose");

const conectarDB = async () => {
  if (!process.env.MONGO_URI) {
    console.error("Falta MONGO_URI en el archivo de entorno");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB conectado a:", mongoose.connection.name);
  } catch (error) {
    console.error("Error al conectar con MongoDB:", error.message);
    process.exit(1);
  }
};

module.exports = conectarDB;
