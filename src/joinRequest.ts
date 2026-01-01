import { Devvit, ModMailService, ModMailTrigger, ConversationData, ModMailConversationState } from "@devvit/public-api";
import { ModMail, User } from "@devvit/protos";
import {AppSetting, DenialType, DenialAction, } from "./settings.js";


Devvit.configure({
  redditAPI: true,
  redis: true,
});

export async function handleModMailEvent(event: ModMail, context: Devvit.Context): Promise<void> {
    const settings = await context.settings.getAll();
    console.log("ModMail event triggered");

    const convo = await context.reddit.modMail.getConversation({
     conversationId: event.conversationId,
     markRead: true});

    console.log(`Conversation state: ${convo.conversation?.state}, Event conversation state / new or not : ${event.conversationState}, join id: ${event.conversationId}`);

    if (!((convo.conversation?.state === "JoinRequests"))) { // TERMINATION CONDITION: Do nothing if message isn't the start of a join request
        console.log("Not a new join request, exiting.");
        return;
    } else if (event.messageAuthor == null) { //TERMINATION CONDITION: Do nothing if no message author, shouldn't be possible but the compilers yelling at me
        console.log("No message author, exiting.");
        return;
    } 

    const goodSubreddits = (settings[AppSetting.GoodSubreddits] as string)?.split(",").map((s) => s.trim().toLowerCase()) || [];
    const badSubreddits = (settings[AppSetting.BadSubreddits] as string)?.split(",").map((s) => s.trim().toLowerCase()) || [];
    const score = await countSubInteraction(event.messageAuthor!.id, goodSubreddits, badSubreddits, context);

    console.log(`User ${event.messageAuthor!.name} has a good subreddit score of ${score[0]} and a bad subreddit score of ${score[1]}.`);
    await approveCheck(convo.conversation || {}, context, score);
    await context.reddit.modMail.archiveConversation(convo.conversation?.id || "");
    return;
}

async function countSubInteraction(userID: string, goodSubList: string[], badSubList: string[], context: Devvit.Context): Promise<[number, number]> { // Checks how many comments/posts a user has made in the given sublist
    let count = 0;
    const user = await context.reddit.getUserById(userID);
    if (!user) { // User doesn't exist, something has gone wrong if this is triggered
        return [-1, -1];
    }
    const settings = await context.settings.getAll();

    const comCap = settings[AppSetting.CommentCheck] as number; // Cap for iterating through comments
    const postCap = settings[AppSetting.PostCheck] as number; // Cap for iterating through posts

    let numComGood = 0;
    let numPostGood = 0;
    let numComBad = 0;
    let numPostBad = 0;
    console.log ('comcap: ' + comCap + ' postcap: ' + postCap);
    // Iterate comments safely
    const comments = (await user.getComments({ limit: comCap }).all()) ?? [];
    for (const comment of comments) { // Count occurences of good and bad subs in comments
        const sub = comment.subredditName.toLowerCase();
        console.log(`Checking subreddit: ${sub}`);
        if (goodSubList.includes(sub)) {
            numComGood++;
        }
        if (badSubList.includes(sub)) {
            numComBad++;
        }

    }

    // Iterate posts safely 
    const posts = (user.getPosts({ limit: postCap }).children) ?? [];
    for (const post of posts) { // Count occurences of good and bad subs in posts
        const sub = post.subredditName.toLowerCase();
        if (goodSubList.includes(sub)) {
            numPostGood++;
        }
        if (badSubList.includes(sub)) {
            numPostBad++;
        }
    }

    return [numComGood + numPostGood, numComBad + numPostBad];
}

async function approveCheck (convo: ConversationData, context: Devvit.Context, score: [number, number]): Promise<void> { //Check user scores against requirements from settings
    const settings = await context.settings.getAll();
    const dType = await settings[AppSetting.DenialType] as DenialType;
    const scoreCheck = 
        [settings[AppSetting.NumGoodSubs] as number,
         settings[AppSetting.NumBadSubs] as number];

    console.log(`Denial type: ${dType}, Good sub score needed: ${scoreCheck[0]}, Bad sub score needed: ${scoreCheck[1]}`);
    
    if (dType === DenialType.Off) {
            if (score[0] >= scoreCheck[0]) {
                await context.reddit.modMail.approveConversation(convo.id || "");
                console.log(`Approved join request for convo ${convo.id} based on good subreddit activity.`);
            } else {
                console.log(`Did not approve join request for convo ${convo.id}; user did not meet good subreddit activity threshold.`);
            }
            return; 
        } else if (dType === DenialType.FlatRate) {
            if (score[1] >= scoreCheck[1]) {
                console.log(`Denied join request for convo ${convo.id} based on bad subreddit activity.`);
                await denyUser(convo, context);
            } else if (score[0] >= scoreCheck[0]) {
                await context.reddit.modMail.approveConversation(convo.id || "");
                console.log(`Approved join request for convo ${convo.id} based on good subreddit activity.`);
            }
            return;
        }
        else if (dType === DenialType.Dynamic) {
            if (score[1] - score[0] >= scoreCheck[1]) {
                console.log(`Denied join request for convo ${convo.id} based on dynamic scoring.`);
                await denyUser(convo, context);
            } else if (score[0] - score[1] >= scoreCheck[0]) {
                await context.reddit.modMail.approveConversation(convo.id || "");
                console.log(`Approved join request for convo ${convo.id} based on dynamic scoring.`);
            }
    }
}

async function denyUser(convo: ConversationData, context: Devvit.Context): Promise<void> {
    const dAct = await context.settings.get(AppSetting.DenialAction) as DenialAction;
    const settings = await context.settings.getAll();
    switch (dAct) {
        case DenialAction.FlagUser:
            console.log(`Flagging user for convo ${convo.id} (functionality unimplemented).`);
            break;
        case DenialAction.BanUser:
            console.log(`Banning user for convo ${convo.id} (functionality unimplemented).`);
            break;
    }

    return;
}
