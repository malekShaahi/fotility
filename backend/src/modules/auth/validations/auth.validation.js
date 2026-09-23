import Joi from "joi";
import { password, passwordChange } from "./custom.validation.js";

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

export const login = {
  body: Joi.object().keys({
    identifier: Joi.string().required(),
    password: Joi.string().required().custom(password),
  }),
};

export const changePassword = {
  body: Joi.object().keys({
    oldPassword: Joi.string().required(),
    newPassword: Joi.string()
      .required()
      .custom(password)
      .custom(passwordChange),
    passwordConfirm: Joi.string()
      .required()
      .custom(password)
      .valid(Joi.ref("newPassword"))
      .messages({ "any.only": "passwordConfirm must match new password" }),
  }),
};

export const emailRequest = {
  body: Joi.object().keys({
    email: Joi.string().required().email(),
  }),
};

export const resetPassword = {
  body: Joi.object().keys({
    password: Joi.string().required().custom(password),
    passwordConfrim: Joi.string()
      .required()
      .valid(Joi.ref("password"))
      .messages({ "any.only": "passwordConfirm must match new password" }),
  }),
  params: Joi.object().keys({
    token: Joi.string().required(),
  }),
};

export const verifyEmail = {
  params: Joi.object().keys({
    token: Joi.string().required(),
  }),
};
