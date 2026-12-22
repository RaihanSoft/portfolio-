// App Store catalogue: plain data only (no imports), so src/apps/meta.js can import it safely.
export const STORE_APPS = {
  calculator: {
    name: "Calculator", w: 300, h: 470, category: "Utilities", size: "1.8 MB",
    blurb: "Quick sums with a classic keypad.",
    desc: "A fast, familiar calculator with a big readable display. Type straight from the keyboard — digits, operators, Enter for equals, Backspace to fix a typo and Esc to clear.",
  },
  calendar: {
    name: "Calendar", w: 780, h: 540, category: "Productivity", size: "6.4 MB",
    blurb: "Your month at a glance, with events.",
    desc: "Browse any month, jump back to today and add simple events to any day. Days with plans get a dot, and everything is saved on this Mac.",
  },
  clock: {
    name: "Clock", w: 580, h: 540, category: "Utilities", size: "5.1 MB",
    blurb: "World clock, stopwatch and timer.",
    desc: "See the time in cities around the world, time laps with the stopwatch, or set a timer that chimes and notifies you when it's done — even while the window is minimized.",
  },
  reminders: {
    name: "Reminders", w: 760, h: 540, category: "Productivity", size: "7.3 MB",
    blurb: "Lists for everything you need to do.",
    desc: "Make lists, add reminders with due dates and tick them off. Smart lists gather what's due today, what's scheduled and what you've already completed.",
  },
  weather: {
    name: "Weather", w: 780, h: 620, category: "Weather", size: "9.8 MB",
    blurb: "Live forecasts for any city.",
    desc: "Current conditions, an hourly forecast and a 10-day outlook for any city in the world or your current location. Powered by Open-Meteo.",
  },
  maps: {
    name: "Maps", w: 920, h: 620, category: "Navigation", size: "14.2 MB",
    blurb: "Find places on a live world map.",
    desc: "Search for cities and towns anywhere, zoom in and out, and switch map styles. Maps are drawn by OpenStreetMap and open in full with one click.",
  },
  sketch: {
    name: "Sketch", w: 880, h: 620, category: "Graphics & Design", size: "4.6 MB",
    blurb: "A simple canvas for doodles and ideas.",
    desc: "Draw with a smooth pen, erase, pick colours and brush sizes, and undo as far back as you like. Your drawing is kept between visits and saves as a PNG.",
  },
  dictionary: {
    name: "Dictionary", w: 700, h: 620, category: "Reference", size: "11.5 MB",
    blurb: "Definitions, pronunciations and synonyms.",
    desc: "Look up any English word to see its meanings, examples and pronunciation. Tap a synonym to explore further; recent searches are kept for you.",
  },
  news: {
    name: "News", w: 740, h: 660, category: "News", size: "8.7 MB",
    blurb: "Top tech stories from Hacker News.",
    desc: "The Hacker News front page, the latest stories, Ask HN and Show HN in one tidy reader. Search every story ever posted and open articles in a new tab.",
  },
  converter: {
    name: "Converter", w: 660, h: 480, category: "Utilities", size: "2.9 MB",
    blurb: "Convert units as you type.",
    desc: "Length, weight, temperature, area, volume, speed, time and data. Conversions update live in both directions, with every unit listed at a glance.",
  },
  stickies: {
    name: "Stickies", w: 740, h: 540, category: "Productivity", size: "2.2 MB",
    blurb: "Colourful notes for quick thoughts.",
    desc: "Jot things down on bright sticky notes. Pick from six colours, edit anytime and they stay right where you left them.",
  },
  g2048: {
    name: "2048", w: 420, h: 600, category: "Games", size: "3.4 MB",
    blurb: "Slide, merge, reach 2048.",
    desc: "The addictive number puzzle. Slide tiles with the arrow keys or a swipe, merge matching numbers and chase your best score.",
  },
};

export const STORE_ORDER = [
  "weather", "calculator", "calendar", "reminders", "clock", "maps",
  "news", "dictionary", "sketch", "converter", "stickies", "g2048",
];
