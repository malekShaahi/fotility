import Joi from "joi";
import { objectId } from "../validations/custom.validation.js";

export const updateUser = {
  body: Joi.object().keys({
    name: Joi.string().required(),
    email: Joi.string().required().email(),
  }),
};
