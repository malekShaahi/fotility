import Theme from "../models/Theme.js";

export const addTheme = async (req, res) => {
  try {
    const allowedFields = [
      "themeName",
      "background",
      "surface",
      "surface2",
      "elevated",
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
        Object.entries(themeData.gradientData).filter(([keys]) =>
          allowedGradientFields.includes(keys),
        ),
      );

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
