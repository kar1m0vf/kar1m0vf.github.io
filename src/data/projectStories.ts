import type { ProjectStory, ProjectTheme } from '../types';

export const projectStories: Record<ProjectTheme, ProjectStory> = {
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
