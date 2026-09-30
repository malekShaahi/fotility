import {
  createTheme,
  getThemes,
  deleteThemeByName,
} from "../services/theme.service.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const addTheme = catchAsync(async (req, res) => {
  const body = req.body;

  const newTheme = await createTheme(body);

  return res.status(200).json({
    status: "success",
    message: `successful create ${newTheme.themeName} theme`,
  });
});

export const getAllThems = catchAsync(async (req, res) => {
  const themes = await getThemes({ select: "themeName gradient -_id" });

  if (!themes.length) throw new ApiError(404, "not found themes");

  return res.status(200).json({ status: "success", themes });
});

export const deleteTheme = catchAsync(async (req, res) => {
  const { name } = req.params;

  const deleteTheme = await deleteThemeByName(name);

  if (!deleteTheme)
    throw new ApiError(400, "No theme with this name was found.");

  return res.status(204).json({ status: "success" });
});
