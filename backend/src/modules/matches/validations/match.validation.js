import Joi from "joi";

export const predictionValidation = {
  body: Joi.object().keys({
    homeScore: Joi.number().integer().min(0).required(),
    awayScore: Joi.number().integer().min(0).required(),
    matchId: Joi.string().required(),
  }),
};
