import Joi from "joi";

export const validationTheme = {
  body: Joi.object().keys({
    themeName: Joi.string().required().min(3),
    background: Joi.string().required(),
    surface: Joi.string().required(),
    surface2: Joi.string().required(),
    elevated: Joi.string().required(),
    border: Joi.string().required(),
    primary: Joi.string().required(),
    secondary: Joi.string().required(),
    accent: Joi.string().required(),
    highlight: Joi.string().required(),
    danger: Joi.string().required(),
    warning: Joi.string().required(),
    gradient: Joi.object()
      .keys({
        deg: Joi.string().required(),
        color1: Joi.string().required(),
        color2: Joi.string().required(),
        color3: Joi.string(),
      })
      .required(),
  }),
};
