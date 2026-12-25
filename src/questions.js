/* Every setup question. s: asked only with one of these services. req: we cannot start without it. */
export const SECTIONS = [
 {
  "id": "biz",
  "n": "Your business",
  "d": "The official details. We need these to match your tax papers exactly, because phone companies check them.",
  "f": [
   {
    "id": "legal",
    "l": "Legal business name",
    "h": "Exactly as it appears on your tax papers.",
    "req": true,
    "ac": "organization"
   },
   {
    "id": "dba",
    "l": "Name customers know you by",
    "h": "Leave blank if it's the same."
   },
   {
    "id": "type",
    "l": "Type of business",
    "t": "sel",
    "o": [
     "Sole proprietorship",
     "LLC",
     "Corporation",
     "Partnership",
     "Co-operative",
     "Nonprofit",
     "I'm not sure"
    ],
    "req": true
   },
   {
    "id": "ein",
    "l": "Business tax ID (EIN)",
    "h": "Nine digits. Never enter a Social Security number here. A sole proprietor without an EIN can skip this. An LLC needs one, and the IRS gives them out free.",
    "s": [
     "calls",
     "reviews"
    ]
   },
   {
    "id": "regm",
    "l": "Mobile number for the text message check",
    "t": "tel",
    "h": "A real cell phone, not a landline. The phone companies will text you a code.",
    "req": true,
    "s": [
     "calls",
     "reviews"
    ]
   },
   {
    "id": "addr",
    "l": "Business address",
    "h": "The street address on your tax papers, not a PO box.",
    "req": true,
    "wide": true,
    "ac": "street-address"
   },
   {
    "id": "showaddr",
    "l": "Should customers see this address?",
    "t": "sel",
    "o": [
     "Yes, customers come to us",
     "No, we go to customers",
     "Both"
    ],
    "req": true
   },
   {
    "id": "pubphone",
    "l": "Phone number customers call",
    "t": "tel",
    "req": true,
    "ac": "tel"
   },
   {
    "id": "pubemail",
    "l": "Email customers should use",
    "t": "email"
   },
   {
    "id": "role",
    "l": "Your position",
    "h": "Owner, manager, office lead."
   },
   {
    "id": "since",
    "l": "Year you started"
   },
   {
    "id": "lic",
    "l": "License numbers",
    "h": "Include the state for each one.",
    "wide": true
   },
   {
    "id": "ins",
    "l": "Are you insured or bonded?",
    "t": "sel",
    "o": [
     "Insured",
     "Insured and bonded",
     "Neither",
     "I'm not sure"
    ]
   },
   {
    "id": "tz",
    "l": "Time zone",
    "t": "sel",
    "o": [
     "Eastern",
     "Central",
     "Mountain",
     "Arizona",
     "Pacific",
     "Alaska",
     "Hawaii"
    ],
    "req": true
   }
  ]
 },
 {
  "id": "work",
  "n": "Your services",
  "d": "What you do, what it costs and where you go.",
  "f": [
   {
    "id": "trade",
    "l": "What kind of work do you do?",
    "h": "For example, residential plumbing and drain cleaning.",
    "req": true,
    "wide": true
   },
   {
    "id": "svc",
    "l": "Services you offer",
    "t": "rows",
    "o": [
     "Service",
     "Price or starting price",
     "How long it takes"
    ],
    "h": "Start with your five most common jobs. A rough price is fine, or write \"quote first\".",
    "req": true,
    "wide": true
   },
   {
    "id": "best",
    "l": "Which jobs do you want more of?",
    "t": "area"
   },
   {
    "id": "never",
    "l": "Which jobs don't you take?",
    "t": "area"
   },
   {
    "id": "area",
    "l": "Towns or ZIP codes you serve",
    "t": "area",
    "req": true,
    "wide": true
   },
   {
    "id": "fee",
    "l": "Service call or trip fee",
    "h": "Include when you waive it."
   },
   {
    "id": "efee",
    "l": "After-hours or emergency fee"
   },
   {
    "id": "warr",
    "l": "Warranty or guarantee you offer",
    "t": "area"
   },
   {
    "id": "cancel",
    "l": "Cancellation policy",
    "t": "area"
   }
  ]
 },
 {
  "id": "hours",
  "n": "Your hours",
  "d": "When you're open, and what happens when you're not.",
  "f": [
   {
    "id": "hrs",
    "l": "Business hours",
    "t": "hours",
    "req": true,
    "wide": true
   },
   {
    "id": "hol",
    "l": "Holidays and days you close",
    "t": "area"
   },
   {
    "id": "emerg",
    "l": "Do you take emergency calls after hours?",
    "t": "sel",
    "o": [
     "Yes, any time",
     "Yes, for some jobs",
     "No"
    ],
    "req": true
   },
   {
    "id": "emergw",
    "l": "Which jobs count as an emergency?",
    "t": "area",
    "if": [
     "emerg",
     [
      "Yes, any time",
      "Yes, for some jobs"
     ]
    ]
   }
  ]
 },
 {
  "id": "site",
  "n": "Your website",
  "s": [
   "site"
  ],
  "d": "What you have today and how you'd like to come across. Never send us a password. We'll help you add us safely.",
  "f": [
   {
    "id": "url",
    "l": "Current website address",
    "h": "Write \"none\" if you don't have one.",
    "req": true
   },
   {
    "id": "dom",
    "l": "Who controls your web address?",
    "t": "sel",
    "o": [
     "I do",
     "A web company or a friend",
     "I don't have one",
     "I'm not sure"
    ],
    "req": true
   },
   {
    "id": "reg",
    "l": "Where was it bought?",
    "h": "GoDaddy, Namecheap, Squarespace or similar.",
    "if": [
     "dom",
     [
      "I do",
      "A web company or a friend",
      "I'm not sure"
     ]
    ]
   },
   {
    "id": "mail",
    "l": "Do you have email at that web address?",
    "t": "sel",
    "o": [
     "Yes",
     "No",
     "I'm not sure"
    ],
    "h": "We need to know so your email keeps working when the site changes.",
    "if": [
     "dom",
     [
      "I do",
      "A web company or a friend",
      "I'm not sure"
     ]
    ]
   },
   {
    "id": "want",
    "l": "Web address you would like",
    "h": "Give us two or three choices.",
    "if": [
     "dom",
     [
      "I don't have one"
     ]
    ]
   },
   {
    "id": "logo",
    "l": "Do you have a logo?",
    "t": "sel",
    "o": [
     "Yes, and I have the file",
     "Yes, but only on paper or a truck",
     "No"
    ]
   },
   {
    "id": "color",
    "l": "Colors you use",
    "h": "Truck, shirts, signs."
   },
   {
    "id": "like",
    "l": "Websites you like",
    "t": "area",
    "h": "They don't have to be in your trade."
   },
   {
    "id": "story",
    "l": "How did you get started?",
    "t": "area",
    "h": "Two or three sentences in your own words.",
    "wide": true
   },
   {
    "id": "why",
    "l": "Why do customers choose you?",
    "t": "area",
    "wide": true
   },
   {
    "id": "say",
    "l": "Anything that must or must not be on the site?",
    "t": "area",
    "wide": true
   },
   {
    "id": "pics",
    "l": "How will you send photos?",
    "t": "sel",
    "o": [
     "Text them",
     "Email them",
     "Mail prints",
     "I don't have any yet"
    ],
    "h": "Best ones: you, your crew, your truck and finished jobs.",
    "req": true
   }
  ]
 },
 {
  "id": "goog",
  "n": "Google and reviews",
  "s": [
   "google"
  ],
  "d": "Your listing stays yours. You remain the owner, and you add us as a manager.",
  "f": [
   {
    "id": "gbp",
    "l": "Is your business on Google Maps?",
    "t": "sel",
    "o": [
     "Yes, and I can sign in",
     "Yes, but someone else controls it",
     "Yes, but I can't get in",
     "No",
     "I'm not sure"
    ],
    "req": true
   },
   {
    "id": "gmail",
    "l": "Google email that owns the listing",
    "t": "email",
    "h": "The email only, never the password. If there's no listing yet, use the Google email you'd like to own it."
   },
   {
    "id": "gwho",
    "l": "Who else has access to it?"
   },
   {
    "id": "other",
    "l": "Other pages you have",
    "t": "area",
    "h": "Facebook, Yelp, Nextdoor, Angi, BBB."
   },
   {
    "id": "tone",
    "l": "How should review replies sound?",
    "t": "sel",
    "o": [
     "Friendly",
     "Professional",
     "Short and simple"
    ],
    "req": true
   },
   {
    "id": "bad",
    "l": "What should we do about a bad review?",
    "t": "sel",
    "o": [
     "Check with me before replying",
     "Reply politely, then tell me"
    ],
    "req": true
   }
  ]
 },
 {
  "id": "book",
  "n": "Booking and invoices",
  "d": "How jobs get onto your schedule and how you get paid.",
  "s": [
   "booking"
  ],
  "f": [
   {
    "id": "now",
    "l": "How do you track jobs today?",
    "t": "multi",
    "o": [
     "Paper or whiteboard",
     "Phone calendar",
     "Spreadsheet",
     "QuickBooks",
     "Jobber",
     "Housecall Pro",
     "ServiceTitan",
     "Square Appointments",
     "Vagaro",
     "Booksy",
     "OpenTable",
     "Resy",
     "Toast",
     "Other software"
    ],
    "req": true,
    "wide": true
   },
   {
    "id": "blink",
    "l": "Your booking page link, if you have one",
    "wide": true
   },
   {
    "id": "cust",
    "l": "Where is your customer list?",
    "t": "sel",
    "o": [
     "On paper",
     "In my phone",
     "In a spreadsheet",
     "In QuickBooks",
     "In other software",
     "I don't have one"
    ],
    "req": true
   },
   {
    "id": "custn",
    "l": "About how many customers?",
    "t": "num"
   },
   {
    "id": "how",
    "l": "When someone books online",
    "t": "sel",
    "o": [
     "Put it straight on my schedule",
     "Send me a request to approve"
    ],
    "req": true
   },
   {
    "id": "bookable",
    "l": "Which services can be booked without a quote?",
    "t": "area",
    "wide": true
   },
   {
    "id": "lead",
    "l": "How much notice do you need?",
    "t": "sel",
    "o": [
     "Same day is fine",
     "One day",
     "Two days",
     "Three days or more"
    ],
    "req": true
   },
   {
    "id": "max",
    "l": "Most jobs you can do in a day",
    "t": "num"
   },
   {
    "id": "gap",
    "l": "Travel time between jobs",
    "t": "sel",
    "o": [
     "15 minutes",
     "30 minutes",
     "45 minutes",
     "One hour"
    ]
   },
   {
    "id": "users",
    "l": "People who need a login",
    "t": "rows",
    "o": [
     "Name",
     "Mobile number",
     "Job"
    ],
    "h": "Your plan includes one. Extra users are $29 a month each.",
    "wide": true
   },
   {
    "id": "tax",
    "l": "Sales tax",
    "h": "The rate, and what you charge it on. Ask your accountant if you're not sure."
   },
   {
    "id": "dep",
    "l": "Deposit you ask for",
    "h": "For example, half up front on jobs over $1,000."
   },
   {
    "id": "terms",
    "l": "When is payment due?",
    "t": "sel",
    "o": [
     "When the job is done",
     "Within 7 days",
     "Within 15 days",
     "Within 30 days"
    ],
    "req": true
   },
   {
    "id": "pay",
    "l": "How do customers pay you?",
    "t": "multi",
    "o": [
     "Cash",
     "Check",
     "Card",
     "Bank transfer",
     "Zelle or Venmo"
    ],
    "wide": true
   },
   {
    "id": "card",
    "l": "Do you want to take cards online?",
    "t": "sel",
    "o": [
     "Yes",
     "No",
     "I'm not sure"
    ],
    "h": "You'd enter your bank and identity details yourself, directly with the payment company. We never see them."
   },
   {
    "id": "qb",
    "l": "Which bookkeeping software do you use?",
    "t": "sel",
    "o": [
     "None",
     "QuickBooks Online",
     "QuickBooks Desktop",
     "Xero",
     "Other"
    ]
   }
  ]
 },
 {
  "id": "phone",
  "n": "Answering your phone",
  "d": "What the automated assistant should say, ask and do.",
  "s": [
   "calls"
  ],
  "f": [
   {
    "id": "carrier",
    "l": "Phone company for your business number",
    "h": "Verizon, AT&T, Spectrum, Google Voice or similar.",
    "req": true
   },
   {
    "id": "line",
    "l": "What kind of phone line is it?",
    "t": "sel",
    "o": [
     "Cell phone",
     "Landline",
     "Internet phone",
     "I'm not sure"
    ],
    "req": true
   },
   {
    "id": "when",
    "l": "When should the assistant answer?",
    "t": "sel",
    "o": [
     "When I don't pick up",
     "After hours only",
     "After hours, and when I don't pick up",
     "Every call"
    ],
    "req": true
   },
   {
    "id": "pron",
    "l": "How do you say your business name?",
    "h": "Spell it the way it sounds, if people get it wrong."
   },
   {
    "id": "greet",
    "l": "How should the assistant sound?",
    "t": "sel",
    "o": [
     "Casual",
     "Professional",
     "Brief"
    ],
    "req": true
   },
   {
    "id": "ask",
    "l": "What must it ask every caller?",
    "t": "area",
    "h": "For example, the address, the problem, and whether water is still running.",
    "req": true,
    "wide": true
   },
   {
    "id": "faq",
    "l": "Questions callers ask most, and your answers",
    "t": "area",
    "wide": true
   },
   {
    "id": "quote",
    "l": "Can it give prices?",
    "t": "sel",
    "o": [
     "Yes, starting prices",
     "Only the service call fee",
     "No, never"
    ],
    "req": true
   },
   {
    "id": "dont",
    "l": "What should it never say or promise?",
    "t": "area"
   },
   {
    "id": "words",
    "l": "Words that mean \"get me now\"",
    "t": "area",
    "h": "Burst pipe, no heat, gas smell, sparks.",
    "req": true
   },
   {
    "id": "esc",
    "l": "When it hears one of those",
    "t": "sel",
    "o": [
     "Transfer the call",
     "Text me right away"
    ],
    "req": true
   },
   {
    "id": "escn",
    "l": "Name and mobile number to reach in an emergency",
    "h": "It must be a different number from your business line.",
    "req": true
   },
   {
    "id": "chg",
    "l": "Can callers cancel or move a visit themselves?",
    "t": "sel",
    "o": [
     "Yes, both",
     "Move only",
     "No, send it to me"
    ],
    "req": true
   },
   {
    "id": "lang",
    "l": "Languages your callers speak"
   }
  ]
 },
 {
  "id": "mkt",
  "n": "Ads and follow-up",
  "d": "How we bring customers in and keep them coming back.",
  "s": [
   "ads",
   "follow",
   "reviews",
   "social",
   "priority"
  ],
  "f": [
   {
    "id": "bud",
    "s": [
     "ads"
    ],
    "l": "Monthly ad budget",
    "h": "The most you want Google to charge you in a month.",
    "req": true
   },
   {
    "id": "adsv",
    "s": [
     "ads"
    ],
    "l": "Which services should we advertise?",
    "t": "area",
    "req": true
   },
   {
    "id": "adar",
    "s": [
     "ads"
    ],
    "l": "Where should ads show?",
    "t": "area",
    "h": "Include any towns to leave out.",
    "req": true
   },
   {
    "id": "offer",
    "s": [
     "ads"
    ],
    "l": "Any offers we can use?",
    "t": "area"
   },
   {
    "id": "adold",
    "s": [
     "ads"
    ],
    "l": "Have you run Google Ads before?",
    "t": "sel",
    "o": [
     "Yes, I have the account",
     "Yes, through an agency",
     "No",
     "I'm not sure"
    ],
    "req": true
   },
   {
    "id": "adn",
    "s": [
     "ads"
    ],
    "l": "Google Ads customer number",
    "h": "Ten digits, at the top of your Google Ads page.",
    "if": [
     "adold",
     [
      "Yes, I have the account",
      "Yes, through an agency"
     ]
    ]
   },
   {
    "id": "comp",
    "s": [
     "ads"
    ],
    "l": "Who are your main competitors?",
    "t": "area"
   },
   {
    "id": "soc",
    "s": [
     "social"
    ],
    "l": "Social pages to post on",
    "t": "multi",
    "o": [
     "Facebook",
     "Instagram",
     "Google listing",
     "Nextdoor",
     "None yet"
    ],
    "wide": true
   },
   {
    "id": "post",
    "s": [
     "social"
    ],
    "l": "Do you want to approve posts first?",
    "t": "sel",
    "o": [
     "Yes, every one",
     "Only the first month",
     "No, go ahead"
    ],
    "req": true
   },
   {
    "id": "qf",
    "s": [
     "follow"
    ],
    "l": "When a quote gets no answer, when should we nudge?",
    "t": "sel",
    "o": [
     "After two days, then a week",
     "After three days, then two weeks",
     "Once, after a week"
    ],
    "req": true
   },
   {
    "id": "inv",
    "s": [
     "follow"
    ],
    "l": "When should we remind customers about an unpaid invoice?",
    "t": "sel",
    "o": [
     "Three days late, then two weeks",
     "One week late, then a month",
     "Only when I ask"
    ],
    "req": true
   },
   {
    "id": "rr",
    "s": [
     "reviews"
    ],
    "l": "When should we ask for a review?",
    "t": "sel",
    "o": [
     "Same day",
     "Next day",
     "Three days later"
    ],
    "req": true
   },
   {
    "id": "rem",
    "s": [
     "reviews"
    ],
    "l": "When should appointment reminders go out?",
    "t": "sel",
    "o": [
     "The day before",
     "Two hours before",
     "Both"
    ],
    "req": true
   },
   {
    "id": "em",
    "s": [
     "social"
    ],
    "l": "Have your customers agreed to get emails from you?",
    "t": "sel",
    "o": [
     "Yes",
     "Some of them",
     "No",
     "I'm not sure"
    ]
   },
   {
    "id": "mcall",
    "s": [
     "priority"
    ],
    "l": "Best time for the monthly 15-minute call"
   }
  ]
 },
 {
  "id": "rep",
  "n": "Your monthly report",
  "d": "What you want to see and how it should reach you.",
  "f": [
   {
    "id": "rdet",
    "l": "How much detail?",
    "t": "sel",
    "o": [
     "Everything",
     "Just the number"
    ],
    "req": true
   },
   {
    "id": "rdel",
    "l": "How should it reach you?",
    "t": "sel",
    "o": [
     "Email",
     "Paper mail",
     "Both"
    ],
    "req": true
   },
   {
    "id": "mailto",
    "l": "Mailing address for the report",
    "wide": true,
    "if": [
     "rdel",
     [
      "Paper mail",
      "Both"
     ]
    ],
    "ac": "street-address"
   },
   {
    "id": "avg",
    "l": "What a typical job pays",
    "h": "We use this to estimate what your booked jobs are worth."
   },
   {
    "id": "goal",
    "l": "What would make this worth it to you?",
    "t": "area",
    "wide": true
   },
   {
    "id": "any",
    "l": "Anything else we should know?",
    "t": "area",
    "wide": true
   }
  ]
 }
];
