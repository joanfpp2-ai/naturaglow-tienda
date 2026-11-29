const mongoose = require("mongoose");

// Mensajes de validación de Mongoose en español
const mensajes = mongoose.Error.messages;

mensajes.general.required = "El campo '{PATH}' es obligatorio";
mensajes.String.enum = "'{VALUE}' no es un valor permitido para '{PATH}'";
mensajes.String.match = "El formato de '{PATH}' no es válido";
mensajes.String.minlength = "'{PATH}' debe tener al menos {MINLENGTH} caracteres";
mensajes.String.maxlength = "'{PATH}' no puede tener más de {MAXLENGTH} caracteres";
mensajes.Number.min = "'{PATH}' no puede ser menor que {MIN}";
mensajes.Number.max = "'{PATH}' no puede ser mayor que {MAX}";
