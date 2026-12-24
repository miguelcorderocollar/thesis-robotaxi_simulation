import type {
  DeploymentRange,
  DistributionRange,
  GeneralInputKey,
  ImpactConfig,
  Region,
  SimulationConfig,
} from "./types";

// The prediction updated on 24 December 2026. The 2021 thesis numbers live in
// data.ts and stay as published. Each number here that differs from the thesis
// has an entry in PREDICTION_CHANGES, and a test checks that none is missing.

const range = (min: number, bear: number, bull: number, max: number): DistributionRange => ({ min, bear, bull, max });
/** A known number: the model uses it in every simulation. */
const known = (value: number): DistributionRange => range(value, value, value, value);

export const UPDATED_INPUT_RANGES: Record<GeneralInputKey, DistributionRange> = {
  "Price/Mile": range(0.9, 1.2, 2.2, 3.4),
  "Price/Mile Asia": range(0.3, 0.4, 0.8, 1.2),
  "Costs/Mile": range(0.2, 0.3, 0.5, 0.8),
  "Platform fee": range(0.15, 0.25, 0.35, 0.45),
  "Hours/day": range(3, 5, 10, 15),
  "Days/week": range(4.5, 5.6, 6.5, 7),
  "Miles/hour": range(10, 13, 17, 20),
  "% ocupacy": range(0.35, 0.45, 0.65, 0.69),
  "Network Participation": range(0.02, 0.06, 0.18, 0.3),
  "Car Lifespan": range(10, 13, 18, 20),
};

/** Cars Tesla built each year. */
export const ACTUAL_PRODUCTION = {
  2022: 1369611,
  2023: 1845985,
  2024: 1773443,
  2025: 1654667,
} as const;
// The engine starts from the thesis figure for 2021, which was 858,000 (Tesla
// later reported 930,422). Growth in 2022 is measured from that same start so
// that production in 2022 and every later year lands on the real number.
const ENGINE_START_2021 = 858000;
const growth = (to: number, from: number) => known(Number((to / from - 1).toFixed(6)));

export const UPDATED_GROWTH_BY_YEAR: Record<string, DistributionRange> = {
  2022: growth(ACTUAL_PRODUCTION[2022], ENGINE_START_2021),
  2023: growth(ACTUAL_PRODUCTION[2023], ACTUAL_PRODUCTION[2022]),
  2024: growth(ACTUAL_PRODUCTION[2024], ACTUAL_PRODUCTION[2023]),
  2025: growth(ACTUAL_PRODUCTION[2025], ACTUAL_PRODUCTION[2024]),
  // 1,324,535 built from January to September, plus about 480,000 in the last quarter.
  2026: range(0.07, 0.08, 0.1, 0.115),
  2027: range(-0.08, 0.01, 0.13, 0.25),
  2028: range(-0.08, 0.02, 0.18, 0.35),
  2029: range(-0.08, 0.04, 0.24, 0.45),
  2030: range(-0.08, 0.04, 0.22, 0.4),
  2031: range(-0.06, 0.04, 0.16, 0.28),
  2032: range(-0.06, 0.04, 0.16, 0.28),
  2033: range(-0.06, 0.04, 0.16, 0.28),
  2034: range(-0.05, 0.02, 0.12, 0.2),
  2035: range(-0.05, 0.02, 0.12, 0.2),
  2036: range(-0.05, 0.02, 0.12, 0.2),
  2037: range(-0.04, 0.01, 0.07, 0.12),
  2038: range(-0.04, 0.01, 0.07, 0.12),
  2039: range(-0.04, 0.01, 0.07, 0.12),
};
/** Used when someone extends the simulation past 2039. */
export const UPDATED_GROWTH_AFTER_2039 = range(-0.04, 0, 0.04, 0.08);

export const UPDATED_REGIONAL_DISTRIBUTION: Record<Region, DistributionRange> = {
  USA: range(0.28, 0.31, 0.37, 0.41),
  Canada: range(0.008, 0.01, 0.02, 0.03),
  Europe: range(0.13, 0.16, 0.22, 0.27),
  China: range(0.22, 0.26, 0.35, 0.4),
  "APAC excl China": range(0.06, 0.08, 0.16, 0.22),
};

/** When owners can add their own cars and those cars carry riders with no driver. */
export const UPDATED_DEPLOYMENT_DATES: Record<Region, DeploymentRange> = {
  USA: { min: "01/04/2027", bear: "01/01/2028", bull: "01/01/2031", max: "01/01/2035" },
  Canada: { min: "01/01/2028", bear: "01/01/2029", bull: "01/01/2033", max: "01/01/2037" },
  Europe: { min: "01/01/2028", bear: "01/01/2030", bull: "01/01/2034", max: "01/01/2039" },
  China: { min: "01/01/2028", bear: "01/01/2030", bull: "01/01/2035", max: "01/01/2040" },
  "APAC excl China": { min: "01/01/2028", bear: "01/07/2029", bull: "01/01/2034", max: "01/01/2038" },
};

export const UPDATED_IMPACT_CONFIG: ImpactConfig = {
  co2PerMile: {
    Europe: { ice: 378.2, ev: 101.4 },
    USA: { ice: 395, ev: 122 },
    China: { ice: 419.137551, ev: 265.413012 },
  },
  co2Produced: { USA: 5035561500, Europe: 4844096000, China: 12417493000 },
  alaCostPerGallon: 1.15,
  usaMpg: 23.4,
  carsUsa: 271.1e6,
  avgMilesCar: 10787,
  hoursInYear: 8760,
  productivityPerHour: { USA: 81.8, Europe: 71.1, China: 20.59, Canada: 69.76 },
  gdpByRegion: {
    USA: 30769700 * 1e6,
    Europe: 21325260 * 1e6,
    China: 19498039.4 * 1e6,
    Canada: 2321181.5 * 1e6,
  },
};

const ACTUAL_US_MILES: Record<number, number> = {
  2022: 3194637,
  2023: 3237130,
  2024: 3267320,
  2025: 3306475,
  2026: 3336747,
};
const US_MILES_GROWTH = 0.005;
/** From VMT_JUNE_ROLLING_MEAN, repeated because data.ts imports this file. */
const THESIS_US_MILES_2026 = 3289773;

/** US vehicle miles in the 12 months to June, in millions. */
export function updatedUsVmt(year: number): number {
  return ACTUAL_US_MILES[year] ?? ACTUAL_US_MILES[2026] * (1 + US_MILES_GROWTH) ** (year - 2026);
}

export interface PredictionChange {
  label: string;
  /** "fact": a published figure. "judgement": our estimate from the sources. */
  basis: "fact" | "judgement";
  /** The settings this entry explains, as paths into SimulationConfig. */
  covers: string[];
  /** The same value as text, for either prediction. */
  read: (config: SimulationConfig) => string;
  why: string;
  sources: { name: string; url: string }[];
}

const money = (value: number) => `$${value.toFixed(2)}`;
const percent = (value: number) => `${Number((value * 100).toFixed(1))}%`;
const plain = (value: number) => String(value);
function rangeText(value: DistributionRange, format: (value: number) => string): string {
  return value.min === value.max
    ? format(value.min)
    : `${format(value.min)} to ${format(value.max)} (${format(value.bear)} to ${format(value.bull)})`;
}
const input = (key: GeneralInputKey, format: (value: number) => string) => (config: SimulationConfig) =>
  rangeText(config.generalInputs[key], format);
const year = (date: string) => {
  const [, month, yearText] = date.split("/");
  return `${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(month) - 1]} ${yearText}`;
};
const dates = (region: Region) => (config: SimulationConfig) => {
  const date = config.deploymentDates[region];
  return `${year(date.min)} to ${year(date.max)} (${year(date.bear)} to ${year(date.bull)})`;
};
const share = (region: Region) => (config: SimulationConfig) => rangeText(config.regionalDistribution[region], percent);
const yearly = (...years: number[]) => (config: SimulationConfig) =>
  years.map((entry) => {
    const { bear, bull } = config.growthByYear[String(entry)];
    return `${entry}: ${bear === bull ? percent(bear) : `${percent(bear)} to ${percent(bull)}`}`;
  }).join(", ");

const TESLA_2025 = { name: "Tesla Q4 2025 update", url: "https://assets-ir.tesla.com/tesla-contents/IR/TSLA-Q4-2025-Update.pdf" };
const TESLA_Q3_2026 = { name: "Tesla Q3 2026 update", url: "https://assets-ir.tesla.com/tesla-contents/IR/TSLA-Q3-2026-Update.pdf" };
const TESLA_CALL = { name: "Tesla Q3 2026 call", url: "https://stockanalysis.com/stocks/tsla/transcripts/712902-q3-2026/" };
const ACEA = { name: "ACEA, November 2026", url: "https://www.acea.auto/files/Press_release_car_registrations_November_2026.pdf" };
const FHWA_VM1 = { name: "US FHWA, table VM-1, 2024", url: "https://datahub.transportation.gov/resource/9ey8-2qc4.json?year=2024" };
const FHWA_MILES = { name: "US FHWA, through FRED", url: "https://fred.stlouisfed.org/series/M12MTVUSM227NFWA" };
const NYC_TLC = { name: "New York taxi commission", url: "https://www.nyc.gov/assets/tlc/downloads/pdf/electric_for_hire_vehicles_and_charging_infrastructure.pdf" };

export const PREDICTION_CHANGES: PredictionChange[] = [
  {
    label: "When owners' cars start driving riders: USA",
    basis: "judgement",
    covers: ["deploymentDates.USA"],
    read: dates("USA"),
    why: "It has not happened yet. Tesla runs its own driverless cars in Texas and Florida, but owners cannot add theirs. Tesla suspects the first ones could join around April to June 2027. Its earlier dates slipped, and each state decides, so the range runs much later.",
    sources: [TESLA_CALL, { name: "Electrek, December 2026", url: "https://electrek.co/2026/12/03/musk-tesla-cybercab-sales-mkbhd-bet-shareholder-meeting/" }, { name: "Texas vehicle register", url: "https://www.txdmv.gov/sites/default/files/body-files/AV_Program_Report_12012026.pdf" }],
  },
  {
    label: "Start date: Canada",
    basis: "judgement",
    covers: ["deploymentDates.Canada"],
    read: dates("Canada"),
    why: "We found no approval for driverless owner cars with paying riders. We assume Canada follows the USA by a year or more.",
    sources: [{ name: "ChargeNews, November 2026", url: "https://chargenews.ca/blog/tesla-owners-join-robotaxi-network-nov-2026" }],
  },
  {
    label: "Start date: Europe",
    basis: "judgement",
    covers: ["deploymentDates.Europe"],
    read: dates("Europe"),
    why: "On 15 December 2026 EU countries backed Tesla's driver assistance, where a person must still watch the road. Driverless cars need a separate approval that Tesla does not have.",
    sources: [{ name: "Electrek, December 2026", url: "https://electrek.co/2026/12/15/tesla-assisted-driving-fsd-eu-approval-vote/" }],
  },
  {
    label: "Start date: China",
    basis: "judgement",
    covers: ["deploymentDates.China"],
    read: dates("China"),
    why: "Tesla has only a partial approval for driver assistance, where a person must still watch the road. We found no approval for driverless Teslas.",
    sources: [{ name: "Electrek, December 2026", url: "https://electrek.co/2026/12/04/tesla-china-partial-approval-assisted-driving-vs-fsd/" }],
  },
  {
    label: "Start date: rest of Asia-Pacific",
    basis: "judgement",
    covers: ["deploymentDates.APAC excl China"],
    read: dates("APAC excl China"),
    why: "South Korea and Australia allow Tesla's driver assistance. Japan does not yet. South Korea plans driverless taxis from 2028.",
    sources: [{ name: "Seoul Economic Daily, December 2026", url: "https://en.sedaily.com/realestate/2026/12/17/korea-bets-on-500-million-km-of-self-driving-tests-by-2029" }, { name: "Teslant, on Japan", url: "https://teslant.com/en/rumors/tesla-fsd-japan-2026-target-not-tesla-alone-nikkei-2026-10" }],
  },
  {
    label: "Teslas whose owners take part",
    basis: "judgement",
    covers: ["generalInputs.Network Participation", "networkParticipation"],
    read: input("Network Participation", percent),
    why: "1.74 million drivers pay for Tesla's self-driving software, about 17% of the 10.2 million cars it has delivered. Older cars lack the computer to drive alone, and 43% of Americans say they would refuse to earn money this way. We found no survey of Tesla owners.",
    sources: [TESLA_Q3_2026, { name: "YouGov, 2025", url: "https://business.yougov.com/content/52635-reality-checks-talkshow-adam-ragozzino-autonomous-vehicles" }],
  },
  {
    label: "Growth in cars built, 2022 to 2025",
    basis: "fact",
    covers: ["growthByYear.2022", "growthByYear.2023", "growthByYear.2024", "growthByYear.2025"],
    read: yearly(2022, 2023, 2024, 2025),
    why: "What Tesla really built: 1,369,611 cars, then 1,845,985, 1,773,443 and 1,654,667. The thesis expected roughly 50% to 60% more every year. Our 2022 figure looks higher than the real 47% because the model starts from the thesis count for 2021, which was too low.",
    sources: [TESLA_2025],
  },
  {
    label: "Growth in cars built, 2026",
    basis: "judgement",
    covers: ["growthByYear.2026"],
    read: yearly(2026),
    why: "Tesla built 1,324,535 cars from January to September. We add about 480,000 for the last quarter, close to what analysts expect it to deliver.",
    sources: [TESLA_Q3_2026, { name: "TradingKey, December 2026", url: "https://www.tradingkey.com/analysis/stocks/us-stocks/262354240-tesla-q4-deliveries-preview-tsla-stock-381-72-pivot-477000-consensus-record-year-december-20-2026-tradingkey" }],
  },
  {
    label: "Growth in cars built, 2027 to 2030",
    basis: "judgement",
    covers: ["growthByYear.2027", "growthByYear.2028", "growthByYear.2029", "growthByYear.2030"],
    read: yearly(2027, 2028, 2029, 2030),
    why: "Centred near analysts' forecasts of about 1.9 million cars in 2027 and 2.6 to 3 million in 2030. Tesla aims for about 5 million a year by 2030, which would need faster growth than our usual case.",
    sources: [{ name: "Forecasts, March 2026", url: "https://electrek.co/2026/03/26/tesla-tsla-q1-2026-delivery-consensus-365000-analyst-estimates/" }, { name: "Forecasts, September 2026", url: "https://driveteslacanada.ca/news/tesla-q3-2026-delivery-consensus-462000/" }, TESLA_CALL],
  },
  {
    label: "Growth in cars built, 2031 onwards",
    basis: "judgement",
    covers: ["growth", ...Array.from({ length: 9 }, (_, index) => `growthByYear.${2031 + index}`)],
    read: yearly(2031, 2034, 2037, 2039),
    why: "Nobody publishes a forecast this far out. We let growth slow down over time, and years with a fall are possible, as in 2024 and 2025. Growth starts from a smaller number of cars than the thesis expected.",
    sources: [TESLA_2025],
  },
  {
    label: "Tesla cars that go to the USA",
    basis: "judgement",
    covers: ["regionalDistribution.USA", "regionalShares"],
    read: share("USA"),
    why: "About 36% of Tesla's sales in 2025 and 29% in the first nine months of 2026. Tesla does not publish this, so the US figure is an industry estimate.",
    sources: [{ name: "Cox Automotive, October 2026", url: "https://www.coxautoinc.com/wp-content/uploads/2026/10/Q3-2026-Kelley-Blue-Book-EV-Sales-Report-updated-as-of-10-12-26.pdf" }, { name: "Electrive, January 2026", url: "https://www.electrive.com/2026/01/14/ev-sales-in-the-us-plummet-as-expected" }],
  },
  {
    label: "Tesla cars that go to Canada",
    basis: "judgement",
    covers: ["regionalDistribution.Canada"],
    read: share("Canada"),
    why: "Canadian sales fell by more than 60% in 2025, to about 1% of the total, from about 3% the year before.",
    sources: [{ name: "Drive Tesla Canada", url: "https://driveteslacanada.ca/news/tesla-sales-in-canada-fell-more-than-60-in-2025/" }],
  },
  {
    label: "Tesla cars that go to Europe",
    basis: "judgement",
    covers: ["regionalDistribution.Europe"],
    read: share("Europe"),
    why: "About 15% in 2025 and close to 19% in 2026, below what the thesis expected.",
    sources: [ACEA],
  },
  {
    label: "Tesla cars that go to China",
    basis: "judgement",
    covers: ["regionalDistribution.China"],
    read: share("China"),
    why: "About 38% in 2025, falling to about 27% in 2026 as local brands grow. Cars built in Shanghai for other countries are not counted here.",
    sources: [{ name: "CnEVPost, December 2026", url: "https://cnevpost.com/2026/12/08/tesla-china-retail-shanghai-plant-exports-nov-2026/" }, { name: "Teslarati, on 2025", url: "https://www.teslarati.com/tesla-chinas-domestic-sales-fell-4-8-in-2025-but-its-not-doom-and-gloom/" }],
  },
  {
    label: "Tesla cars that go to the rest of Asia-Pacific",
    basis: "judgement",
    covers: ["regionalDistribution.APAC excl China"],
    read: share("APAC excl China"),
    why: "Sales here are growing fast. South Korea alone took 111,019 cars from January to November 2026, against 59,916 in all of 2025.",
    sources: [{ name: "Teslant, November 2026", url: "https://teslant.com/en/news/tesla-korea-november-2026-first-import-brand-past-100000-model-y-overtakes-sorento-2026-12" }, { name: "CarExpert, on Australia", url: "https://www.carexpert.com.au/car-news/vfacts-november-2026-new-vehicle-sales-rise-on-the-back-of-chinese-cars-evs" }],
  },
  {
    label: "Price per mile outside Asia",
    basis: "judgement",
    covers: ["generalInputs.Price/Mile", "pricePerMile"],
    read: input("Price/Mile", money),
    why: "Tesla rides in Austin were quoted at about $2.35 to $3.63 a mile in late 2026. We expect prices to fall as more cars join, but not as low as the thesis did.",
    sources: [{ name: "Tesla North, 4 December 2026", url: "https://teslanorth.com/2026/12/04/tesla-cybercab-austin-fares-miami-december-2026/" }, { name: "Tesla North, 30 November 2026", url: "https://teslanorth.com/2026/11/30/tesla-cybercab-austin-robotaxi-fares-uber-comparison/" }],
  },
  {
    label: "Price per mile in Asia",
    basis: "judgement",
    covers: ["generalInputs.Price/Mile Asia", "pricePerMileAsia"],
    read: input("Price/Mile Asia", money),
    why: "Ordinary ride-hailing in Shanghai costs about $0.31 to $0.48 a mile. The top of the range leaves room for dearer countries such as Japan and Australia.",
    sources: [{ name: "Longbridge, December 2026", url: "https://longbridge.com/en/news/309288388" }],
  },
  {
    label: "Owner's cost per paid mile",
    basis: "judgement",
    covers: ["generalInputs.Costs/Mile", "costsPerMile"],
    read: input("Costs/Mile", money),
    why: "In the USA, electricity, upkeep and insurance cost about $0.30 for each mile an ordinary electric car drives. A working car spreads its insurance over more miles, but almost half of them have no rider. Tesla says it has not yet reached its own goal of $0.30 per paid mile. The model uses one cost for every region.",
    sources: [{ name: "AAA driving costs, 2026", url: "https://newsroom.aaa.com/wp-content/uploads/2026/09/8-YDC-Brochure_2026-1.pdf" }, { name: "Tesla call transcript", url: "https://singjupost.com/transcript-tesla-tsla-q3-2026-earnings-call/" }],
  },
  {
    label: "Hours a day each car works",
    basis: "judgement",
    covers: ["generalInputs.Hours/day", "hoursPerDay"],
    read: input("Hours/day", plain),
    why: "Nobody publishes this. New York ride-hailing cars cover about 78 miles a day and Waymo's about 143. Our middle value gives about 112, as owners also need their cars.",
    sources: [NYC_TLC, { name: "Waymo, December 2026", url: "https://waymo.com/blog/2026/12/2026-year-in-review/" }],
  },
  {
    label: "Years a car lasts",
    basis: "judgement",
    covers: ["generalInputs.Car Lifespan", "carLifespan"],
    read: input("Car Lifespan", plain),
    why: "British records show electric cars lasting about 18 years. Taxis wear out sooner, so the range starts lower. The model uses this for every Tesla, and most of them never work as taxis.",
    sources: [{ name: "London School of Economics, 2025", url: "https://www.lse.ac.uk/news/latest-news-from-lse/a-january-25/battery-powered-electric-vehicles-bevs-match-petrol-diesel-for-longevity" }, { name: "New York taxi rule", url: "https://www.nyc.gov/assets/tlc/downloads/pdf/newly_passed_rule_drv_veh_owner_updated.pdf" }],
  },
  {
    label: "Miles driven in the USA, year to June 2026",
    basis: "fact",
    covers: ["vmt.milesTable"],
    read: (config) => `${((config.vmt.milesTable === "2026" ? updatedUsVmt(2026) : THESIS_US_MILES_2026) / 1e6).toFixed(2)} trillion`,
    why: "The government's count for all vehicles. The thesis had to forecast it.",
    sources: [FHWA_MILES],
  },
  {
    label: "Growth in US miles after 2026",
    basis: "judgement",
    covers: ["vmt.milesTable"],
    read: (config) => (config.vmt.milesTable === "2026" ? "0.5% a year" : "None"),
    why: "Close to the latest count: 0.4% more in the year to October 2026 than the year before.",
    sources: [FHWA_MILES],
  },
  {
    label: "Miles an average US car drives a year",
    basis: "fact",
    covers: ["impact.avgMilesCar"],
    read: (config) => config.impact.avgMilesCar.toLocaleString("en-US"),
    why: "The thesis used the figure per driver. This is the figure per car, which is what the model needs.",
    sources: [FHWA_VM1],
  },
  {
    label: "Fuel use of US cars, miles per gallon",
    basis: "fact",
    covers: ["impact.usaMpg"],
    read: (config) => plain(config.impact.usaMpg),
    why: "The thesis used the figure for new cars. This is the average for all cars on the road.",
    sources: [FHWA_VM1],
  },
  {
    label: "Cars in the USA",
    basis: "fact",
    covers: ["impact.carsUsa"],
    read: (config) => `${(config.impact.carsUsa / 1e6).toFixed(1)} million`,
    why: "Registered cars and light trucks in 2024. No result uses this number today.",
    sources: [FHWA_VM1],
  },
  {
    label: "CO₂ per mile in Europe, petrol and electric",
    basis: "fact",
    covers: ["impact.co2PerMile.Europe"],
    read: (config) => `${Math.round(config.impact.co2PerMile.Europe.ice)} g and ${Math.round(config.impact.co2PerMile.Europe.ev)} g`,
    why: "For medium cars sold in 2025, counting how the car, fuel and electricity are made. From the same organisation the thesis used.",
    sources: [{ name: "ICCT, July 2025", url: "https://theicct.org/wp-content/uploads/2025/07/ID-392-%E2%80%93-Life-cycle-GHG_report_final.pdf" }],
  },
  {
    label: "CO₂ per mile in the USA, petrol and electric",
    basis: "judgement",
    covers: ["impact.co2PerMile.USA"],
    read: (config) => `${Math.round(config.impact.co2PerMile.USA.ice)} g and ${Math.round(config.impact.co2PerMile.USA.ev)} g`,
    why: "Halfway between sedans and SUVs of 2024. We read the values off the report's charts, so they are approximate.",
    sources: [{ name: "ICCT, July 2024", url: "https://theicct.org/wp-content/uploads/2024/07/ID-180-%E2%80%93-US-GHGs_brief_final.pdf" }],
  },
  {
    label: "Yearly CO₂ of the USA, Europe and China",
    basis: "fact",
    covers: ["impact.co2Produced"],
    read: (config) => (["USA", "Europe", "China"] as const).map((region) => `${(config.impact.co2Produced[region] / 1e9).toFixed(2)}`).join(", ") + " billion tonnes",
    why: "Figures for 2025. Europe is the whole continent, including Russia, as in the thesis.",
    sources: [{ name: "Our World in Data", url: "https://ourworldindata.org/grapher/annual-co2-emissions-per-country" }],
  },
  {
    label: "Size of the economy: USA, Europe, China, Canada",
    basis: "fact",
    covers: ["impact.gdpByRegion"],
    read: (config) => (["USA", "Europe", "China", "Canada"] as const).map((region) => `$${(config.impact.gdpByRegion[region]! / 1e12).toFixed(1)}`).join(", ") + " trillion",
    why: "GDP for 2025. Europe means the 27 EU countries here.",
    sources: [{ name: "World Bank", url: "https://data.worldbank.org/indicator/NY.GDP.MKTP.CD?locations=US-EU-CN-CA" }],
  },
  {
    label: "Value of an hour of work: USA, Europe, China, Canada",
    basis: "judgement",
    covers: ["impact.productivityPerHour"],
    read: (config) => (["USA", "Europe", "China", "Canada"] as const).map((region) => `$${config.impact.productivityPerHour[region]!.toFixed(0)}`).join(", "),
    why: "Estimates for 2025 from one source that covers all four. We could not tell which source the thesis used, so part of the change may come from a different method.",
    sources: [{ name: "ILO", url: "https://rplumber.ilo.org/data/indicator/?id=GDP_2HRW_NOC_NB_A&ref_area=USA+CAN+CHN+X92&format=.csv" }],
  },
];

export const KEPT_FROM_THESIS =
  "Tesla's cut of each fare (15% to 45%), the share of miles with a rider (35% to 69%) and average speed still fit what Uber, Lyft, Waymo and New York report. We found no better source for days worked per week, CO₂ per mile in China or the health cost of petrol.";
