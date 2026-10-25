import { createVist, getDialyVistors } from "../services/analyitc.service.js";
import catchAsync from "../../../core/utils/catchAsync.js";
import ApiError from "../../../core/errors/ApiError.js";

export const visitorCounting = catchAsync(async (req, res) => {
  const body = req.body;

  await createVist({ visitorId: body.visitorId, event: body.event }, req);

  return res
    .status(200)
    .json({ status: "success", message: "Visitor successfully registered" });
});

export const getVistorCount = catchAsync(async (req, res) => {
  const vistors = await getDialyVistors();

  if (!vistors.length)
    return res.status(200).json({ status: "success", visitorCount: 0 });

  return res
    .status(200)
    .json({ status: "success", visitorCount: vistors[0].visitorsCount });
});
