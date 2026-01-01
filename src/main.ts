import { Devvit, MenuItemOnPressEvent, Subreddit } from "@devvit/public-api";
import { appSettings } from "./settings.js";
import { handleModMailEvent } from "./joinRequest.js";

Devvit.configure({
  redis: true,
  redditAPI: true
});

//Then, in any function that has a reference to Devvit.Context:
//const redis = context.redis;

Devvit.addSettings(appSettings);

Devvit.addTrigger({
  event: "ModMail",
  onEvent: handleModMailEvent as any,
});

export default Devvit;