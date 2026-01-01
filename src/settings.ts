import { SettingsFormField, SettingsFormFieldValidatorEvent } from "@devvit/public-api";

export enum AppSetting {
    GoodSubreddits = "goodSubreddits",
    BadSubreddits = "badSubreddits",
    DenialType = "denialType",
    DenialAction = "denialAction",
    NumGoodSubs = "numGoodSubs",
    NumBadSubs = "numBadSubs",
    CommentCheck = "commentCheck",
    PostCheck = "postCheck",
}

function selectFieldHasOptionChosen (event: SettingsFormFieldValidatorEvent<string[]>): void | string {
    if (event.value?.length !== 1) {
        return "You must choose an option";
    }
}

export enum DenialType {
    Off = "off",
    FlatRate = "flat",
    Dynamic = "dynamic",
}

export enum DenialAction {
    FlagUser = "flagUser",
    BanUser = "banUser",
}

export const appSettings: SettingsFormField[] = [
    {
        type: "group",
        label: "Detection Options",
        helpText: "what ever dude",
        fields: [
            {
                type: "paragraph",
                name: AppSetting.GoodSubreddits,
                label: "Enter a comma-separated list of subreddits to watch -> (ex. 4tran4, artttt, etc.)",
                helpText: "Subreddits to scan for to check for automatic approval.",
            },
            {
                type: "number",
                name: AppSetting.NumGoodSubs,
                label: "Number of posts/comments approved subs a user must be active in to be automatically approved",
                helpText: "Defaults to 1",
                defaultValue: 1,
            },
            {
                type: "select",
                name: AppSetting.DenialType,
                label: "Used to specify whether to deny users from specific subreddits.",
                helpText: "Off by default. Flat rate meanas ",
                options: [
                    { label: "Off", value: DenialType.Off },
                    { label: "Flat Rate", value: DenialType.FlatRate },
                    { label: "Dynamic", value: DenialType.Dynamic },
                ],
                defaultValue: [DenialType.Off],
                multiSelect: false,
                onValidate: selectFieldHasOptionChosen,
            },
            {
                type: "select",
                name: AppSetting.DenialAction,
                label: "Action to take when denying a user (based assuming denial condition rather is met rather than just approval condition not being meant).",
                helpText: "Takes place when user participates in banned subs. Flag user or Ban them. (currently unimplemented)",
                options: [
                    { label: "Flag User", value: DenialAction.FlagUser },
                    { label: "Ban User", value: DenialAction.BanUser },
                ],
                defaultValue: [DenialAction.FlagUser],
                multiSelect: false,
                onValidate: selectFieldHasOptionChosen,
            },
            {
                type: "paragraph",
                name: AppSetting.BadSubreddits,
                label: "Enter a comma-separated list of subreddits to watch for automatic denial -> (ex. teenagers, ftmpunished, etc.)",
                helpText: "Subreddits to scan for to check for automatic denial.",
            },
            {
                type: "number",
                name: AppSetting.NumBadSubs,
                label: "Number of posts/comments in denied subs a user must be active in to be automatically denied",
                helpText: "Defaults to 1.",
                defaultValue: 1,
            },
            {
                type: "number",
                name: AppSetting.CommentCheck,
                label: "Number of comments to scan through when vetting a user.",
                defaultValue: 200,
            },
            {
                type: "number",
                name: AppSetting.PostCheck,
                label: "Number of posts to scan through when vetting a user.",
                defaultValue: 100,
            }
        ],
    },
];