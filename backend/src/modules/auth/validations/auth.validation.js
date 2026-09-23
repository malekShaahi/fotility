import Joi from "joi";
import { password } from "./custom.validation.js";

export const register = {
  body: Joi.object().keys({
    email: Joi.string().required().email(),
    name: Joi.string().required(),
    password: Joi.string().required().custom(password),
    passwordConfirm: Joi.string()
      .required()
      .valid(Joi.ref("password"))
      .messages({ "any.only": "passwordConfirm must match password" }),
  }),
};
