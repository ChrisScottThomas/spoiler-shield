# Spoiler Shield

A Chrome extension that keeps the result of a sports game from being given away by YouTube comments or video descriptions, so a viewer can watch a replay or highlights without being spoiled.

## Language

**Spoiler**:
Any text that gives away what happens in a game (most often its result) before the viewer has watched it.
_Avoid_: Leak, giveaway

**Comments**:
Any viewer comment text anywhere on the **Watch Page**: the comments section, the one-comment teaser, a highlighted or pinned comment, and the comments side panel. Does not include **Live Chat Replay**.
_Avoid_: Comment section, replies, discussion

**Description**:
The creator's description of the video on the **Watch Page**, including its collapsed text preview, expanded content and description side panel. Its **Reveal** is independent of **Comments**.
_Avoid_: Summary, caption

**Live Chat Replay**:
The replayed chat that runs alongside a video that was first streamed live. Out of scope: it plays in step with the video, so it can't run ahead of the viewer, and YouTube already lets the viewer close it.
_Avoid_: Chat

**Watch Page**:
The page on the desktop youtube.com site where a single video plays. Shorts, the mobile site and embedded players are not **Watch Pages**.
_Avoid_: Video page, player page

**Hidden**:
The default state of **Comments** and the **Description** on every **Watch Page**: each replaced by its **Placeholder**, so neither section's text is ever on screen, not even for a moment.
_Avoid_: Blocked, filtered, muted

**Placeholder**:
The neutral stand-in for **Hidden** **Comments** or a **Hidden** **Description**. It says which section the extension hid and offers a **Reveal** for that section.
_Avoid_: Banner, overlay, cover

**Reveal**:
The viewer's deliberate, one-click choice to show **Comments** or the **Description** for one loaded video, independently of the other section. It can be undone, is suspended during navigation, survives a completed same-video navigation, and expires when another video loads or the viewer returns with Back, refreshes or opens another tab.
The on-screen button labels "Show comments" and "Show description" are user-facing copy, not domain language.
_Avoid_: Unhide, unblock, show

**Safe List**:
The channels whose **Comments** the viewer has chosen never to hide. Every channel not on it is **Hidden**, in the same way a firewall blocks everything except what is allowed through.
_Avoid_: Allowlist, whitelist, exceptions, block list

**Safe Channel**:
A channel on the **Safe List**.
_Avoid_: Trusted channel, allowed channel
