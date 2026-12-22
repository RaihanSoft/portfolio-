import Calculator from "./Calculator";
import Calendar from "./Calendar";
import Clock from "./Clock";
import Reminders from "./Reminders";
import Weather from "./Weather";
import Maps from "./Maps";
import Sketch from "./Sketch";
import Dictionary from "./Dictionary";
import News from "./News";
import Converter from "./Converter";
import Stickies from "./Stickies";
import G2048 from "./G2048";

export { STORE_APPS, STORE_ORDER } from "./meta";
export { STORE_ICONS } from "./icons";

export const STORE_COMPONENTS = {
  calculator: Calculator,
  calendar: Calendar,
  clock: Clock,
  reminders: Reminders,
  weather: Weather,
  maps: Maps,
  sketch: Sketch,
  dictionary: Dictionary,
  news: News,
  converter: Converter,
  stickies: Stickies,
  g2048: G2048,
};
