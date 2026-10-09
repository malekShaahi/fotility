import Joi from "joi";

export const updateUser = {
  body: Joi.object()
    .keys({
      name: Joi.string(),
      email: Joi.string().email(),
    })
    .or("name", "email"),
};

export const validQuery = {
  query: Joi.object().keys({
    limit: Joi.number().required().max(22),
    page: Joi.number().required().min(0),
  }),
};

export const getUser = {
  body: Joi.object()
    .keys({
      name: Joi.string(),
      id: Joi.string(),
    })
    .xor("name", "id"),
};

export const banUser = {
  params: Joi.object().keys({
    id: Joi.string().required(),
  }),
};

export const updateUserByAdmin = {
  body: Joi.object()
    .keys({
      name: Joi.string(),
      email: Joi.string().email(),
      role: Joi.string().valid("admin", "user", "premium"),
    })
    .or("name", "email", "role"),

  params: Joi.object().keys({
    id: Joi.string().required(),
  }),
};
