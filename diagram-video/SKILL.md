---
name: diagram-video
description: >
  Make a short animated video (MP4, optional GIF) that explains how a request
  or event moves through a system: a component diagram that stays on screen,
  with one container unfolding in place into a sequence diagram, numbered
  captions and a progress bar. Use when the user wants an animated diagram, an
  explainer video or GIF of a flow, a "Night Signal" style D2 animation, a
  sequence diagram that is easier to follow than a static one, or something
  to post in Slack that shows a request path step by step.
---

# Diagram video

You tell one story on one component diagram. The diagram stays on screen in
full color for the whole video. Things that move between components travel
along its arrows as a dot. The one part where the order of calls matters
unfolds in place into a sequence diagram: its boxes stay where they are, and
lifelines grow down from them. A numbered caption names each step, and a
progress bar shows where the viewer is.

The model is D2's [Night Signal](https://d2lang.com/img/animation/night-signal.svg)
example. This skill renders with a plain SVG page and Puppeteer instead of
D2, because D2 needs a TALA license to pin boxes in place, and D2 GIF export
has no transitions.

Files in this folder:

- `template.html`: the renderer, with a worked example in its `STORY` object.
  You edit only `STORY`.
- `record.mjs`: renders the page frame by frame and encodes an MP4 (and a GIF
  with `--gif`).

## Rules for the story

These rules come from drafts that failed. Follow them.

1. Tell the first time first. If the flow has a cold path and a warm path,
   play the cold path, then show what a later request skips. Never open with
   the cached case.
2. Every box on screen takes part in the story. Do not add components only for
   completeness, and do not grey out parts that the captions never explain.
   If a box adds nothing to this story, remove it.
3. Unfold one container only: the part where the order of calls is the point
   (for example, the service that asks two others in turn). Two to four lanes.
   Everything outside it moves as dots on the component arrows.
4. Boxes never move. Lanes grow down from the boxes where they already are.
   Lay out the component diagram so that the lane boxes sit in one row inside
   the container.
5. One caption per step, numbered, one sentence, plain English. The caption
   says what happens and why ("No route is cached, so the proxy asks the
   orchestrator"). Seven or eight steps is enough.
6. Every mark means something that a reader with no context can tell. Do not
   add bold arrows, numbers on arrows, colors or legends that the captions
   do not explain. Labels go on the arrows themselves.
7. Labels never cross lines. The template draws a white outline behind each
   label. Place component labels in clear space, above gaps between
   neighboring boxes, not inside them.
8. Check every fact against the code or the user before you draw it: call
   names, what a reply contains, timeouts, retry intervals, what is cached and
   for how long. A diagram that looks right and is wrong does more harm than
   no diagram. If a step simplifies the real behavior (one retry drawn where
   the code polls), say so to the user.

## Steps

1. Agree on the story before you write anything. Write down the scenes as
   numbered captions, the components, the container and its lanes, and the
   calls in the container. Find the facts in the code (rule 8).
2. Copy `template.html` to a scratch folder as `story.html`. Edit only the
   `STORY` object. The comments in it explain each field:
   - `scenes`: `[time, caption]`. The first one shows before the story starts.
   - `nodes`: boxes with a color (`blue`, `green`, `orange`, `pink`, `gray`,
     `white`). Use `dimUntil` and `sub` for a box that starts during the
     story, such as an app that is not running yet.
   - `container`: its box, its `lanes`, when it unfolds, where rows start,
     and which component edges the lanes replace (`hideEdges`).
   - `edges`: `{from, to}` for a straight edge, `arc` for a curve under the
     row, or `d` for any other route.
   - `rows`: calls, replies, notes and a divider between requests, each with
     the time it appears.
   - `travel`: `[edge, start, end, label]` for a dot that moves along a
     component edge. The optional label replaces the edge's label while the
     dot moves.
3. Keep about one second per row and per travel step, and about 3 seconds per
   scene. Give the viewer 3 seconds on the opening diagram before anything
   moves.
4. Check stills before you record. Open `story.html?t=<seconds>` in headless
   Chrome at several times (the opening, the unfold, the middle and the end),
   and look at each one:

   ```bash
   "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new \
     --hide-scrollbars --window-size=1600,920 \
     --screenshot="$PWD/still.png" "file://$PWD/story.html?t=12"
   ```

   Make sure that no label crosses a line or another label, that rows stay
   inside the container (the page warns in the console if they do not), and
   that the caption matches what moves.
5. Record:

   ```bash
   npm i puppeteer-core   # once, in the scratch folder
   node <this skill>/record.mjs story.html out.mp4 [--gif]
   ```

   It needs Chrome (set `CHROME` if it is not in the usual place) and ffmpeg.
   It takes about a minute for 35 seconds of video.
6. Extract one frame from the MP4 and look at it before you hand it over:
   `ffmpeg -ss 20 -i out.mp4 -frames:v 1 frame.png`.

## Formats

Prefer MP4. Slack, GitHub and most chat tools play it inline. It has full
color and smooth motion, and it is smaller than a GIF. Make a GIF only when the
user asks: GIF has 256 colors and no smooth fades. An animated SVG does not
play inline in Slack.
