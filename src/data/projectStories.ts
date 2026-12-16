import type { ProjectStory } from '../types';
import type { DemoId } from './work';

export const projectStories: Record<DemoId, ProjectStory> = {
  raceflow: {
    flow: ['Exit', 'Choose', 'Walk', 'Queue', 'Enter'],
    decision: 'I changed the signs and kept the gates in place.',
    reason: 'A longer walk for some fans might ease the queue for people heading home. If I opened more gates as well, I couldn’t tell how much difference the signs made.',
    tryIt: 'Switch from “Nearest entrance” to “Fixed signs”. Watch where the crowd splits and compare the wait for regular riders.',
  },
  abb: {
    flow: ['Choose', 'Send', 'Review', 'Edit', 'Resend'],
    decision: 'I kept the selected period visible during edits.',
    reason: 'If a reviewer spots a mistake, the customer needs the old selection for comparison. Resetting the form to 30 days would make that default look like the period they actually requested.',
    tryIt: 'Choose “90 days” and “Send request”, then “Edit period”. Check which period is still selected. Change it and send the request again.',
  },
  shadowops: {
    flow: ['Plan', 'Review', 'Run', 'Pause', 'Check'],
    decision: 'I paused the run instead of retrying automatically.',
    reason: 'A missing reply doesn’t mean the action failed. The duplicate charge might already be flagged. A retry would be quicker than asking someone to look, but it could repeat the same change.',
    tryIt: 'Choose “Approve & run” on the sample order. When the demo pauses, use “Check record” to find out what actually happened.',
  },
  nar: {
    flow: ['Browse', 'Pick', 'Save', 'Reset', 'Return'],
    decision: 'I let you start over without losing your favourite.',
    reason: 'You might be pricing three cakes for a party, then come back for just one. In this demo, starting over resets that quantity to one. The heart is a separate choice: you still like the cake.',
    tryIt: 'Open the chocolate cake, tap “Save” and increase the quantity. Choose “Start over”, then reopen the cake and compare the heart and the quantity.',
  },
  trendyol: {
    flow: ['Price', 'Target', 'Match', 'Time', 'Alert'],
    decision: 'I made the demo show why an alert stays silent.',
    reason: 'Late at night, silence could mean the price is still too high or that you’ve muted alerts. I let you change one setting while keeping the sample price fixed, so you can tell the difference.',
    tryIt: 'Move the current price below your target. Choose “Check price” with “Quiet hours” on, then turn them off and repeat the check.',
  },
  blaster: {
    flow: ['Choose', 'Play', 'Dodge', 'Learn', 'Retry'],
    decision: 'I let you steer and aim with one thumb.',
    reason: 'On a phone, dragging to steer already takes a thumb. Adding a fire button would ask for a second one. With automatic fire, where you steer decides both what you hit and what you dodge.',
    tryIt: 'Choose “Play 15 seconds”. Steer into line with a target, then dodge. Use “Retry” or “Run again” to try a different path.',
  },
};
