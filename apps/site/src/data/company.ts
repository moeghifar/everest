// Every word and number on /company/ lives here. To reuse the landing page for
// another company, edit this file; the components under components/company/
// only lay it out.

/** A point on a drawing, as fractions of its width and height. */
export type Point = [x: number, y: number];

export interface NavItem {
  href: string;
  label: string;
}

export interface Capability {
  name: string;
  text: string;
  deliverables: string[];
}

export interface CaseStudy {
  id: string;
  category: string;
  title: string;
  client: string;
  place: string;
  year: string;
  /** The one figure the project is remembered for, and what it counts. */
  figure: string;
  outcome: string;
  /** Seeds the generated contour map; route is drawn over it. */
  seed: number;
  route: Point[];
}

export interface Step {
  name: string;
  when: string;
  text: string;
  /** Height on the process profile, in metres. */
  elevation: number;
}

export interface Stat {
  value: number;
  prefix?: string;
  suffix?: string;
  label: string;
  note: string;
}

export interface Person {
  name: string;
  role: string;
  bio: string;
  summit: string;
  elevation: number;
}

export interface Testimonial {
  quote: string;
  name: string;
  role: string;
}

export interface Plan {
  name: string;
  /** Per seat and month, before discounts. Omit for a plan quoted by hand. */
  price?: number;
  pitch: string;
  features: string[];
  featured?: boolean;
}

export interface Office {
  city: string;
  address: string[];
  position: string;
}

export const company = {
  name: "Northing",
  legalName: "Northing Terrain AG",
  tagline: "Terrain survey and monitoring for steep ground",
  description:
    "Northing surveys and monitors steep terrain for hydropower, ropeway and mountain-road builders: airborne LiDAR, ground control and slope monitoring, accurate to three centimetres.",
  url: "https://northing.example/company/",
  email: "hello@northing.example",
  phone: "+41 81 555 01 42",
  founded: 2014,
  currency: "EUR",

  nav: [
    { href: "#capabilities", label: "Capabilities" },
    { href: "#work", label: "Work" },
    { href: "#process", label: "Process" },
    { href: "#team", label: "Team" },
    { href: "#pricing", label: "Pricing" },
    { href: "#faq", label: "Questions" },
  ] satisfies NavItem[],
  cta: { href: "#contact", label: "Request a survey" },

  hero: {
    // One entry per line of the headline, so the breaks are the writer's, not the browser's.
    title: ["Know the ground", "before you build", "on it."],
    lede: "Northing surveys and monitors steep terrain for the people who put penstocks, ropeway towers and roads on it. We fly it, walk it, model it to three centimetres, and keep watching after the concrete is poured.",
    primary: { href: "#contact", label: "Request a survey" },
    secondary: { href: "#work", label: "See selected work" },
    // The legend of the map behind the headline.
    sheet: [
      ["Sheet", "1237 Albulapass"],
      ["Contour interval", "20 m"],
      ["Vertical accuracy", "± 3 cm"],
      ["Last flown", "14 September 2026"],
    ] as [term: string, value: string][],
  },

  clients: {
    title: "Ground we have measured for",
    names: ["Hallingkraft", "Alpenbahn", "Tessin Hydro", "Norrfjell", "Kesselring", "Cordillera"],
  },

  capabilities: {
    title: "What we measure",
    lede: "Four services, one subject. Each ends in a document an engineer can sign, not a folder of files nobody opens twice.",
    items: [
      {
        name: "Airborne LiDAR survey",
        text: "Helicopter and fixed-wing LiDAR at 40 points per square metre, under canopy and over snow. You get a classified point cloud and a bare-earth model of the whole site from one weather window.",
        deliverables: [
          "Classified point cloud, LAS 1.4",
          "Bare-earth model at 10 cm",
          "Orthophoto at 3 cm",
        ],
      },
      {
        name: "Ground control",
        text: "Every flight is tied to control points a surveyor walked to. Where the model and the benchmark disagree, the report says so, with the number and a signature under it.",
        deliverables: [
          "GNSS control network",
          "Total-station check shots",
          "Signed accuracy statement",
        ],
      },
      {
        name: "Route and siting studies",
        text: "Penstocks, towers, access roads. We test hundreds of alignments against slope, geology and avalanche paths, then bring you the three worth arguing about.",
        deliverables: ["Ranked alignment options", "Cut and fill volumes", "Hazard overlays"],
      },
      {
        name: "Slope monitoring",
        text: "Radar and repeat flights catch a slope that moves a few millimetres a month. You get an alert with a map and a person to call, long before it becomes an insurance claim.",
        deliverables: [
          "Change maps after every flight",
          "Threshold alerts by SMS and email",
          "Quarterly stability report",
        ],
      },
    ] satisfies Capability[],
  },

  work: {
    title: "Selected ground",
    lede: "Six of 212 projects. The accent line on each map is the thing that got built, or the thing that did not.",
    all: "All work",
    items: [
      {
        id: "holsfjell",
        category: "Hydropower",
        title: "A penstock moved 340 metres east",
        client: "Hallingkraft",
        place: "Hol, Norway",
        year: "2024",
        figure: "€2.1 m",
        outcome: "of rock excavation avoided by re-siting the line off a creeping slope",
        seed: 11,
        route: [
          [0.12, 0.86],
          [0.3, 0.66],
          [0.47, 0.55],
          [0.66, 0.36],
          [0.84, 0.2],
        ],
      },
      {
        id: "parsenn",
        category: "Ropeways",
        title: "Eleven towers in one helicopter season",
        client: "Alpenbahn Graubünden",
        place: "Davos, Switzerland",
        year: "2023",
        figure: "6 weeks",
        outcome: "from first flight to fixed tower positions for a 3.2 km gondola",
        seed: 23,
        route: [
          [0.1, 0.78],
          [0.28, 0.64],
          [0.46, 0.5],
          [0.64, 0.36],
          [0.88, 0.18],
        ],
      },
      {
        id: "route38",
        category: "Monitoring",
        title: "The slope above Route 38",
        client: "Norrfjell Roads",
        place: "Lyngen, Norway",
        year: "2022 to today",
        figure: "14 months",
        outcome: "of warning before a 4 mm a month creep reached the carriageway",
        seed: 37,
        route: [
          [0.06, 0.58],
          [0.26, 0.62],
          [0.5, 0.52],
          [0.72, 0.6],
          [0.94, 0.5],
        ],
      },
      {
        id: "valdor",
        category: "Roads",
        title: "A pass road resurveyed in four days",
        client: "Val d’Or Infrastructure",
        place: "Valais, Switzerland",
        year: "2023",
        figure: "19 km",
        outcome: "flown, checked and modelled after a debris flow, in time to reopen for August",
        seed: 52,
        route: [
          [0.08, 0.3],
          [0.24, 0.44],
          [0.38, 0.34],
          [0.55, 0.56],
          [0.74, 0.5],
          [0.92, 0.7],
        ],
      },
      {
        id: "sambuco",
        category: "Monitoring",
        title: "A dam that settles on schedule",
        client: "Tessin Hydro",
        place: "Ticino, Switzerland",
        year: "2021 to today",
        figure: "412 prisms",
        outcome: "read every six hours, with no unexplained movement in five years",
        seed: 68,
        route: [
          [0.3, 0.74],
          [0.42, 0.62],
          [0.56, 0.58],
          [0.7, 0.64],
        ],
      },
      {
        id: "maule",
        category: "Hydropower",
        title: "Three intake sites out of 212",
        client: "Cordillera Energía",
        place: "Maule, Chile",
        year: "2025",
        figure: "3 of 212",
        outcome: "candidate intakes survived slope, access and glacial-lake screening",
        seed: 81,
        route: [
          [0.14, 0.2],
          [0.32, 0.38],
          [0.44, 0.56],
          [0.62, 0.68],
          [0.86, 0.82],
        ],
      },
    ] satisfies CaseStudy[],
  },

  process: {
    title: "How a survey runs",
    lede: "Seven weeks from signature to handover for a typical site. The order never changes, because each step is cheaper than fixing the one after it.",
    steps: [
      {
        name: "Desk study",
        when: "Week 1",
        text: "We read every existing map, borehole log and avalanche record before anyone boards a helicopter. A third of budget mistakes are already visible here.",
        elevation: 612,
      },
      {
        name: "Flight",
        when: "Weeks 2 and 3",
        text: "LiDAR and imagery in one weather window. We plan for two windows and invoice for one.",
        elevation: 1480,
      },
      {
        name: "Ground control",
        when: "Weeks 3 and 4",
        text: "Surveyors walk to the control points. It is slow and unglamorous, and it is why our accuracy statement carries a signature.",
        elevation: 2140,
      },
      {
        name: "Model",
        when: "Weeks 5 and 6",
        text: "Point cloud to bare earth to the answer you asked for: volumes, alignments, hazard zones.",
        elevation: 2790,
      },
      {
        name: "Handover",
        when: "Week 7",
        text: "A working session with your engineers, not a download link. The model stays live for as long as you keep building.",
        elevation: 3418,
      },
    ] satisfies Step[],
  },

  numbers: {
    title: "The record so far",
    items: [
      {
        value: 41200,
        suffix: " km²",
        label: "of terrain surveyed",
        note: "Since the first flight in 2014, across nine countries.",
      },
      {
        value: 3,
        prefix: "± ",
        suffix: " cm",
        label: "median vertical error",
        note: "Checked by an independent surveyor on every project.",
      },
      {
        value: 212,
        label: "projects delivered",
        note: "From a single tower footing to a 60 km transmission corridor.",
      },
      {
        value: 96,
        suffix: " %",
        label: "of clients came back",
        note: "Most of them within two years, for the next site.",
      },
    ] satisfies Stat[],
  },

  team: {
    title: "Who walks the slope",
    lede: "Thirty-four people in two offices. These six sign the reports. Each is drawn here as the summit they grew up under.",
    people: [
      {
        name: "Annika Solheim",
        role: "Founder, chief surveyor",
        bio: "Twenty years of control networks in places without roads. Still carries the tripod.",
        summit: "Galdhøpiggen",
        elevation: 2469,
      },
      {
        name: "Reto Caviezel",
        role: "Flight operations",
        bio: "Former rescue pilot. Decides whether the weather window is real.",
        summit: "Piz Kesch",
        elevation: 3418,
      },
      {
        name: "Mirela Oancea",
        role: "Geotechnical lead",
        bio: "Doctorate in slope stability. Reads a point cloud the way others read a core sample.",
        summit: "Moldoveanu",
        elevation: 2544,
      },
      {
        name: "Tomás Echeverría",
        role: "Route studies",
        bio: "Has drawn more penstock alignments than anyone should, and rejected most of them.",
        summit: "Cerro Castillo",
        elevation: 2675,
      },
      {
        name: "Ingrid Haugen",
        role: "Monitoring and alerts",
        bio: "Sets the thresholds and answers the phone when one is crossed.",
        summit: "Store Skagastølstind",
        elevation: 2405,
      },
      {
        name: "Jonas Brunner",
        role: "Client engineering",
        bio: "Civil engineer by training. Turns our model into the drawing your contractor needs.",
        summit: "Säntis",
        elevation: 2502,
      },
    ] satisfies Person[],
  },

  testimonials: {
    title: "Said by clients",
    items: [
      {
        quote:
          "Northing told us our preferred penstock line crossed a slope that was moving. Nobody enjoys that meeting. It saved us a year.",
        name: "Kari Nyland",
        role: "Project director, Hallingkraft",
      },
      {
        quote:
          "Theirs is the only accuracy statement I have seen with a name on it. After the second project we stopped commissioning check surveys.",
        name: "Urs Lechner",
        role: "Head of engineering, Alpenbahn Graubünden",
      },
      {
        quote:
          "The alert came on a Sunday with a map and a phone number. The person who answered had walked that slope herself.",
        name: "Sofie Dahl",
        role: "Operations, Norrfjell Roads",
      },
    ] satisfies Testimonial[],
  },

  pricing: {
    title: "What it costs",
    lede: "Flights and fieldwork are quoted per site. The subscription is the living terrain model: hosting, change detection, alerts, and the people who answer when a slope moves.",
    note: "Prices per seat, excluding VAT. Yearly billing charges ten months for twelve. Ten seats or more take 10% off, twenty-five or more take 20%.",
    maxSeats: 40,
    plans: [
      {
        name: "Single sheet",
        price: 120,
        pitch: "One site, one model, for the length of a build.",
        features: [
          "One site up to 25 km²",
          "Bare-earth model and orthophoto, hosted",
          "Measure, section and export in the browser",
          "Email support within two working days",
        ],
      },
      {
        name: "Atlas",
        price: 210,
        pitch: "Every site you own, watched between flights.",
        featured: true,
        features: [
          "Unlimited sites",
          "Change detection after every flight",
          "Threshold alerts by SMS and email",
          "A named surveyor on call, same day",
        ],
      },
      {
        name: "Range",
        pitch: "For operators with a portfolio and a regulator.",
        features: [
          "Everything in Atlas",
          "Sovereign or on-premise hosting",
          "Radar monitoring with a duty engineer, day and night",
          "Framework contract for fieldwork",
        ],
      },
    ] satisfies Plan[],
  },

  faq: {
    title: "Fair questions",
    lede: "The ones procurement asks first. If yours is missing, the form below reaches a surveyor, not a sales desk.",
    items: [
      [
        "How accurate is three centimetres, really?",
        "It is the median vertical difference between our bare-earth model and independent check points on open ground, across every project since 2019. Under dense forest expect six to eight. Each report states the figure for your site, and who measured it.",
      ],
      [
        "Can you fly in winter?",
        "Yes, and sometimes we prefer to. A snow-on flight next to a snow-off one gives snow depth across the whole site, which is what avalanche engineers need. Bare-ground models wait for the melt.",
      ],
      [
        "Who owns the data?",
        "You do. Raw point clouds, models and reports are yours to keep, in open formats, whether or not you continue the subscription. We keep a copy only while we host it for you.",
      ],
      [
        "What if the survey shows our site is a bad idea?",
        "Then you have found out for the price of a survey rather than the price of a foundation. About one project in nine changes location after our report. We say it plainly and show the evidence.",
      ],
      [
        "How fast can you mobilise after a landslide?",
        "A helicopter and crew can leave Chur or Tromsø within 48 hours, weather allowing. Atlas and Range clients have a first change map within 24 hours of landing.",
      ],
      [
        "Do we need a subscription to commission a survey?",
        "No. A survey is a fixed-fee project and ends with files you own. The subscription is for teams who want the model hosted, compared against later flights, and watched.",
      ],
      [
        "Do you work outside the Alps and Scandinavia?",
        "We have delivered projects in Chile, Georgia, Nepal and New Zealand with local flight partners. Our own surveyors travel for ground control wherever the project is.",
      ],
    ] as [question: string, answer: string][],
  },

  contact: {
    title: "Tell us where the ground is.",
    lede: "A location and a sentence about what you want to build is enough. A surveyor replies within one working day with questions, not a brochure.",
    topics: ["A survey quote", "Emergency mobilisation", "Something else"],
    next: [
      "A surveyor reads your message the same day.",
      "We look at the site on existing maps before we call.",
      "You get a fixed quote and a flight window within a week.",
    ],
    offices: [
      {
        city: "Chur",
        address: ["Gäuggelistrasse 7", "7000 Chur, Switzerland"],
        position: "46.8508° N, 9.5320° E",
      },
      {
        city: "Tromsø",
        address: ["Strandvegen 41", "9007 Tromsø, Norway"],
        position: "69.6492° N, 18.9553° E",
      },
    ] satisfies Office[],
  },

  footer: {
    line: "Fictional company, real template. Northing exists to show what the everest landing page can do.",
    columns: [
      {
        title: "Company",
        links: [
          { href: "#capabilities", label: "Capabilities" },
          { href: "#work", label: "Selected work" },
          { href: "#process", label: "Process" },
          { href: "#team", label: "Team" },
        ],
      },
      {
        title: "Working with us",
        links: [
          { href: "#pricing", label: "Pricing" },
          { href: "#faq", label: "Questions" },
          { href: "#contact", label: "Request a survey" },
        ],
      },
      {
        title: "Template",
        links: [
          { href: "/", label: "everest overview" },
          { href: "/islands", label: "Islands" },
          { href: "/styles", label: "Styleguide" },
        ],
      },
    ] satisfies { title: string; links: NavItem[] }[],
  },
};
