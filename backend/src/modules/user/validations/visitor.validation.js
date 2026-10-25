import Joi from "joi";

export const createVisitor = {
  body: Joi.object().keys({
    visitorId: Joi.string().guid().required(),
    event: Joi.string().valid("page_view").required(),
  }),
};
