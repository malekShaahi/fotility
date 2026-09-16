import Theme from "../models/Theme.js";
import ApiError from "../../../core/errors/ApiError.js";
import catchAsync from "../../../core/utils/catchAsync.js";

export const addTheme = catchAsync(async (req, res) => {
  const allowedFields = [
    "themeName",
    "background",
    "surface",
    "surface2",
    "elevated",
    "border",
    "primary",
    "secondary",
    "accent",
    "highlight",
    "danger",
    "warning",
    "gradient",
  ];

  const allowedGradientFields = ["deg", "color1", "color2", "color3"];

  const themeData = Object.fromEntries(
    Object.entries(req.body).filter(([keys]) => allowedFields.includes(keys)),
  );
  if (themeData.gradient)
    themeData.gradient = Object.fromEntries(
      Object.entries(themeData.gradient).filter(([keys]) =>
        allowedGradientFields.includes(keys),
      ),
    );

  if (Object.keys(themeData).length === 0)
    throw new ApiError(400, "No valid theme data provided");

  const newTheme = await Theme.create(themeData);

  if (!newTheme) throw new ApiError(400, "error to create theme");

  return res.status(200).json({
    status: "success",
    message: `successful create ${themeData.themeName} theme`,
  });
});

export const getAllThems = catchAsync(async (req, res) => {
  const themes = await Theme.find().select("themeName gradient -_id").lean();

  if (!themes.length) throw new ApiError(404, "not found themes");

  return res.status(200).json({ status: "success", themes });
});

export const deleteTheme = catchAsync(async (req, res) => {
  const { name } = req.params;

  const deleteTheme = await Theme.findOneAndDelete({ themeName: name });

  if (!deleteTheme) throw new ApiError(400, "error in deleteing");

  return res.status(204).json({ status: "success" });
});
