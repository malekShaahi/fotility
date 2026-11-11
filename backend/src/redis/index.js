import { subscribeMatchLive } from "./subscribers/liveMatch.subscriber.js";
import { subscribeMatchDetails } from "./subscribers/matchDetail.subscriber.js";

const subscribers = [subscribeMatchDetails, subscribeMatchLive];

export const startSubscribers = async () => {
  await Promise.all(subscribers.map((subscribe) => subscribe()));
};
