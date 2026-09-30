import Theme from "../models/Theme.js";
import ApiError from "../../../core/errors/ApiError.js";

export const createTheme = async (body) => {
  return Theme.create(body);
};

export const getThemes = async ({ select }) => {
  let query = Theme.find().lean();

  if (select) query.select(select);

  return await query;
};

export const deleteThemeByName = async (themeName) => {
  return Theme.findOneAndDelete({ themeName });
};
