import type { ProjectStory } from '../types';
import type { DemoId } from './work';

export const projectStories: Record<DemoId, ProjectStory> = {
  raceflow: {
    flow: ['Exit', 'Choose', 'Walk', 'Queue', 'Enter'],
    contribution: 'I simulated the trip from the Baku Grand Prix to the metro for 3,000 spectators. I wanted to know what their arrival would mean for people making their usual journey home.',
    decision: 'Could a longer walk for some fans shorten the queue for everyone else?',
    chapters: [
      {
        label: 'Crowd',
        title: 'Two groups share an entrance.',
        detail: 'I modelled spectators walking from the circuit and regular passengers reaching the same turnstiles. That let me measure the wait for regular passengers separately.',
      },
      {
        label: 'Routing',
        title: 'Change the signs, keep the gates.',
        detail: 'I kept four gates open at Sahil and two at Icherisheher. Then I compared sending fans to the nearest entrance with using signs to direct some of them farther away.',
      },
      {
        label: 'Wait',
        title: 'Look at the people who waited longest.',
        detail: 'For each run I found the time within which 95% of regular passengers got through. Across runs, that figure averaged 8.69 minutes with the nearest entrance and 2.45 minutes with signs.',
      },
    ],
    scope: 'An academic simulation. Baku’s published station totals cover whole days. I had to make assumptions about how many people would arrive each minute.',
    check: 'Switch between the two routing plans. The measured wait changes while the six turnstiles stay in the same places.',
  },
  abb: {
    flow: ['Choose', 'Configure', 'Preview', 'Send', 'Review'],
    contribution: 'On a team at Baku Design Academy, I built the customer request in Azerbaijani and the reviewer’s desk in English. I could follow one document from both sides.',
    decision: 'How can a customer tell what happened to a request after sending it?',
    chapters: [
      {
        label: 'Request',
        title: 'One order can cover several accounts.',
        detail: 'The customer can choose a different language or currency for each account. I kept those choices when someone went back to change an earlier step.',
      },
      {
        label: 'Preview',
        title: 'Check the dates before sending.',
        detail: 'I used the same selections to produce the preview and downloadable PDF. If someone changed the date range, the new dates carried through to both.',
      },
      {
        label: 'Review',
        title: 'See the answer in order history.',
        detail: 'Our team could open the reviewer’s desk in a second tab, update a request and see the new status in the customer’s history.',
      },
    ],
    scope: 'A team prototype for Baku Design Academy using sample records and simulated payments. Use the supplied accounts when trying the full demo.',
    check: 'Choose a statement period, send the sample request and approve it as the reviewer. Check the period on the statement that comes back.',
  },
  shadowops: {
    flow: ['Show', 'Record', 'Draft', 'Review', 'Run'],
    contribution: 'I built and tested a tool that learns a browser task from a demonstration. A person checks the proposed steps before letting the browser repeat them.',
    decision: 'What if the browser cannot tell whether the last change went through?',
    chapters: [
      {
        label: 'Example',
        title: 'Start with one dispute.',
        detail: 'I used a payment dispute as an example of a repeated task. In the local tool, someone shows the browser how to handle one case and ShadowOps records the steps.',
      },
      {
        label: 'Approval',
        title: 'Read the plan before it runs.',
        detail: 'AI turns the recording into a proposed sequence. I made approval a separate step so a person can inspect what the browser is about to do.',
      },
      {
        label: 'Recovery',
        title: 'A second attempt could repeat a change.',
        detail: 'When the outcome is uncertain, the local workflow stops. The reviewer can check the record before deciding whether another attempt makes sense.',
      },
    ],
    scope: 'The public demo uses fictional records. Recording a task, approving it and replaying it with Playwright are features of the local version.',
    check: 'Open the public demo, review a sample dispute and ask the chat about the fictional transactions.',
  },
  nar: {
    flow: ['Browse', 'Find', 'Choose', 'Save', 'Return'],
    contribution: 'For my final project at IT Brains Academy, I built a React storefront. I connected the catalogue, individual desserts and the basket so a customer could leave halfway through choosing and pick up later.',
    decision: 'What should the shop remember when you close the tab?',
    chapters: [
      {
        label: 'Search',
        title: 'An ingredient is enough.',
        detail: 'I indexed the names, flavours and ingredients together. You can look for chocolate, narrow the results to a category and sort what’s left by price. The number of matches comes from the same list you see.',
      },
      {
        label: 'Basket',
        title: 'One cake, one line.',
        detail: 'The basket lives above the individual pages in React. Add the same cake from two different places and the quantity goes up on one line. The item count and total update together.',
      },
      {
        label: 'Persistence',
        title: 'Save the choice, look up the price.',
        detail: 'I keep product IDs and quantities in the browser. The catalogue supplies the details again on the next visit, so a saved choice doesn’t need its own copy of a product.',
      },
    ],
    scope: 'A storefront demo. Checkout confirms locally and clears the cart. There are no real orders, payments or deliveries.',
    check: 'Save a favourite, change pages and refresh. The same browser restores your shortlist. If it can’t read the saved favourites, browsing still works.',
  },
  trendyol: {
    flow: ['Add', 'Set', 'Wait', 'Check', 'Decide'],
    contribution: 'I built a Telegram bot that follows Trendyol products. It keeps a price history, checks each person’s alert rules and delivers updates in Azerbaijani, English, Russian or Turkish.',
    decision: 'If the price drops at midnight, should the bot wake you up?',
    chapters: [
      {
        label: 'Collect',
        title: 'Check a product once.',
        detail: 'A scheduled check and someone opening a product card can ask for the same price at the same time. Both can use one request. Successful results stay in the cache longer than empty ones.',
      },
      {
        label: 'Decide',
        title: 'Keep a history, choose the interruptions.',
        detail: 'I keep the price in SQLite separately from the rules for sending messages. One person can wait for a particular price while another watches for a percentage drop. Quiet hours apply before delivery.',
      },
      {
        label: 'Deliver',
        title: 'An image can fail to arrive.',
        detail: 'I added a text fallback if sending a photo times out. A product’s recorded prices also remain available as a chart and a downloadable history for later comparison.',
      },
    ],
    scope: 'An independent bot. The interactive example here uses sample prices. It never contacts a store or sends a Telegram message.',
    check: 'An automated Python test asks for the same product five times concurrently and checks that the service makes just one fetch.',
  },
  blaster: {
    flow: ['Choose', 'Play', 'Dodge', 'Learn', 'Retry'],
    contribution: 'I built the original Blaster in Python and Pygame, including the menus, arcade action, replays and saved scores. I packaged it for Windows and later made a quick browser version for this site.',
    decision: 'Can you see what went wrong before you try again?',
    chapters: [
      {
        label: 'Feedback',
        title: 'Five seconds to look back.',
        detail: 'The desktop version replays the end of a lost run. You can see the move that caught you out or skip straight to another attempt. A brief recovery window keeps a single collision from costing several lives.',
      },
      {
        label: 'Display',
        title: 'Keep the field in proportion.',
        detail: 'I draw the game and its score on the same 1280 × 720 surface, then scale it to fit the display. You can lower visual effects independently of the difficulty.',
      },
      {
        label: 'Release',
        title: 'From a Python project to a Windows download.',
        detail: 'I automated the checks, packaging and release archive. PyInstaller builds the executable and a PowerShell script prepares a ZIP and checksums. Scores and settings persist between sessions.',
      },
    ],
    scope: 'The original has three ships and an eight-wave offline mode. The short browser game keeps its own best score and leaves out the desktop replay.',
    check: 'A regression test simulates two closely spaced hits and checks that only the first one takes a life during the recovery window.',
  },
};
