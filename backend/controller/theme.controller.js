import Theme from "../models/Theme.js";

export const addTheme = async (req, res) => {
  try {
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
      return res.status(400).json({
        status: "fail",
        message: "No valid theme data provided",
      });

    const newTheme = await Theme.create(themeData);

    if (!newTheme)
      return res
        .status(400)
        .json({ status: "fail", message: "error to create theme" });

    return res.status(200).json({
      status: "success",
      message: `successful create ${themeData.themeName} theme`,
    });
  } catch (error) {
    console.log(`Theme cerate error: ${error.message}`);

    return res.status(500).json({ status: "error", message: "server error" });
  }
};

export const getAllThems = async (req, res) => {
  try {
    const themes = await Theme.find().select("themeName gradient -_id").lean();

    if (!themes.length)
      return res
        .status(404)
        .json({ status: "fail", message: "not found themes" });

    return res.status(200).json({ status: "success", themes });
  } catch (error) {
    console.log(`Theme get error: ${error.message}`);

    return res.status(500).json({ status: "error", message: "server error" });
  }
};

export const deleteTheme = async (req, res) => {
  try {
    const { name } = req.params;

    const deleteTheme = await Theme.findOneAndDelete({ themeName: name });

    if (!deleteTheme)
      return res
        .status(400)
        .json({ status: "fail", message: "error in deleteing" });

    return res.status(204).json({ status: "success" });
  } catch (error) {
    console.log(`Theme delete error: ${error.message}`);

    return res.status(500).json({ status: "error", message: "server error" });
  }
};
