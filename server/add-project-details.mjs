/*
 * The rest of the portfolio detail pages: "PORTFOLIO - Details page 3"
 * through "page 15" in Figma.
 *
 * Every one of those thirteen drawings is the same five bands as the
 * first two — hero, overview, challenge and figures, photographs, call
 * to action — so none of them is a new page. They are the one item
 * template the portfolio already has, with another project's words in
 * it. What a drawing supplies that the record did not have is written
 * here: the overview headline and paragraph, the challenge and the
 * solution, the four figures, the duration line, and three photographs
 * cut from the drawing itself.
 *
 * Two notes on where this and the drawings part company:
 *
 *  - The sector. It is what the hero's eyebrow shows and what the
 *    portfolio filter is built from. The older PORTFOLIO drawing drew
 *    that filter closed, so the sectors were read off the industrial
 *    contact form's Industry list and filed by hand; these thirteen
 *    drawings name one per project, so the drawing's word wins and the
 *    guesses go. Page 3 is the exception: its eyebrow reads
 *    "Department of Defense", which is the client's name and not an
 *    industry, so that record keeps "Marine and ports".
 *
 *  - The hand-typed line breaks in the headings. A heading is broken
 *    in the drawing with a double space; the same words wrap on their
 *    own at the width the page gives them.
 *
 * Run:  node add-project-details.mjs
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/*
 * This machine's own resolver refuses the SRV lookup a mongodb+srv
 * address needs, so the lookup is sent to one that answers it. Only
 * the cluster's host name goes there.
 */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

const local = (value) => ({ en: value, fr: '' });

const file = (image) => ({ url: image.url, alt: image.alt, mimeType: 'image/webp' });

/* Straight off the drawings, unchanged but for the line breaks. */
const PROJECTS = [
  {
    "page": 3,
    "slug": "babcock-victoria-docking",
    "excerpt": "Relocating The Victoria Submarine To A Secure Hangar",
    "body": "Sometimes, a project is unique enough to require adaptation to our mindsets and to invite trusted industry partners to ensure the accessibility of appropriate resources. This was one of them. With the support of our strategic partners, Nickel Bros managed this project from start to finish, ensuring safety, security, and efficiency in each phase.",
    "challenge": "Relocating the 3,980,000 lb (1,990 tons) Victoria submarine from a floating drydock and barge to a secure hangar, with multiple obstructions on the move pathway, including buildings, active shipyard trades to schedule around, and frames to install in congested areas.",
    "solution": "Our engineering team planned the coordination and surveyed all shipyard obstructions. 72 lines of SPMTs elevated and jacked the Victoria off its drydock stands, after a weighted proof roll tested ground conditions and axle loadings, then carried it across ro-ro ramps to the dock wall and across the shipyard, lowering it onto supports in the submarine hangar.",
    "figures": [
      {
        "value": "1,990",
        "label": "TONS"
      },
      {
        "value": "72",
        "label": "lines of SPMTs"
      },
      {
        "value": "400 m",
        "label": "TRANSPORT DISTANCE"
      },
      {
        "value": "2022",
        "label": "Victoria, BC"
      }
    ],
    "sector": "Marine and ports",
    "location": "Victoria, BC",
    "durationText": "2022",
    "heroImage": {
      "url": "/seed/portfolio/bvd-hero.webp",
      "alt": "The Victoria submarine inside the shipyard hangar"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/bvd-1.webp",
        "alt": "The submarine on transporters beside the shipyard building"
      },
      {
        "url": "/seed/portfolio/bvd-2.webp",
        "alt": "The submarine under the raised hangar door on its transporters"
      }
    ]
  },
  {
    "page": 4,
    "slug": "molson-coors-montreal",
    "excerpt": "61 Tanks Delivered During A Pandemic, Ahead Of Schedule",
    "body": "Through 2019 and 2020, Nickel Bros was invited back to assist Molson Coors, this time in Quebec. With short transport curfew windows, and transport passing through multiple jurisdictions and authorities, this project required our permitting, utilities and administrative teams to be on high alert.",
    "challenge": "Short curfew windows on non-highway rural routes, numerous overhead wires, and multiple jurisdictions and permissions to manage while moving 61 tanks through Quebec.",
    "solution": "We negotiated with the Ministry of Transport to move 4 loads per convoy instead of the standard 2, minimizing standby time. Specialized modular hydraulic transporters with lift, lower, and steer capabilities kept the cargo as low to the ground as possible, clearing overhead obstructions and steering around tight single-lane turns.",
    "figures": [
      {
        "value": "61",
        "label": "TANKS"
      },
      {
        "value": "4 Loads",
        "label": "per convoy instead of 2"
      },
      {
        "value": "Ahead",
        "label": "of the intended schedule"
      },
      {
        "value": "2019 to 2020",
        "label": "Montreal, QC"
      }
    ],
    "sector": "Food & Beverage",
    "location": "Montreal, QC",
    "durationText": "2019 to 2020",
    "heroImage": {
      "url": "/seed/portfolio/mcm-hero.webp",
      "alt": "Tanks laid out in the yard at sunset before transport"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/mcm-1.webp",
        "alt": "A tank under escort on the road at dusk"
      },
      {
        "url": "/seed/portfolio/mcm-2.webp",
        "alt": "The loading yard at sunset"
      }
    ]
  },
  {
    "page": 5,
    "slug": "molson-coors-chilliwack-brewery",
    "excerpt": "Installing Brewery Tanks Without Interrupting Construction",
    "body": "Through 2018 and 2019, Nickel Bros had the pleasure of working on the Molson Coors Chilliwack Brewery project. This project was an incredible engineering, health and safety, and logistics opportunity, as it presented unique challenges due to the number of trades working on site and multiple project phases being underway at once, along with the expectation that construction would not be interrupted. With limited space available, traditional installation methods were also rendered obsolete. This project was a fun challenge for our team, and one they handled with enthusiasm and dexterity.",
    "challenge": "Low overhead roofs, other trades delaying the install, and limited access for assembling tank-top walkways. With limited space available, traditional installation methods were not an option.",
    "solution": "With other trades behind schedule, we preassembled and installed walkways and platforms on vertical tanks outside the building, buying the other trades more time to finish work inside. The tanks were then rolled in, lowered onto steel embeds with transporters, and welded and secured.",
    "figures": [
      {
        "value": "73 ft",
        "label": "tank height"
      },
      {
        "value": "39 tons",
        "label": "tank weight"
      },
      {
        "value": "Site Moves",
        "label": "transport distance"
      },
      {
        "value": "2018 to 2019",
        "label": "Chilliwack, BC"
      }
    ],
    "sector": "Food & Beverage",
    "location": "Chilliwack, BC",
    "durationText": "2018 to 2019",
    "heroImage": {
      "url": "/seed/portfolio/mcc-hero.webp",
      "alt": "Vertical brewery tanks standing inside the Chilliwack building"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/mcc-1.webp",
        "alt": "Tanks and transporters on the brewery site"
      },
      {
        "url": "/seed/portfolio/mcc-2.webp",
        "alt": "A crane beside the tanks during the install"
      }
    ]
  },
  {
    "page": 6,
    "slug": "stella-jones-pressure-vessel-replacement-2021",
    "excerpt": "Replacing A Pressure Vessel In A Confined Space",
    "body": "In 2021, Stella Jones required the removal and replacement of one of their pressure vessels. Once the existing vessel was removed and responsibly decommissioned, the new one was transported in two pieces 20 kilometers from the manufacturer to site. The two pieces were then installed into one cohesive unit, with a final weigh-in of 250,000 lbs (125 tons).",
    "challenge": "Removing and replacing a pressure vessel in a confined workspace, while managing the weights and lengths involved in extracting and installing it in a tight space.",
    "solution": "Careful surveying of the workspace and tolerances, unified hydraulic equipment to ensure level lifts, and custom engineering on the extraction and installation system. The new vessel arrived in two sections and was installed as one unit.",
    "figures": [
      {
        "value": "125",
        "label": "tons, final weight"
      },
      {
        "value": "167 ft",
        "label": "vessel length"
      },
      {
        "value": "20 km",
        "label": "by road, each piece"
      },
      {
        "value": "2021",
        "label": "Q2 project date"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "",
    "durationText": "2021",
    "heroImage": {
      "url": "/seed/portfolio/sj21-hero.webp",
      "alt": "The crane rigged beside the Stella Jones building"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/sj21-1.webp",
        "alt": "The pressure vessel on transporters outside the building"
      },
      {
        "url": "/seed/portfolio/sj21-2.webp",
        "alt": "The vessel being drawn in through the building opening"
      }
    ]
  },
  {
    "page": 7,
    "slug": "stella-jones-pressure-vessel-replacement-2022",
    "excerpt": "Removing Two Stacked Tanks And Installing A New One",
    "body": "A great example of a factory-to-foundation project. Nickel Bros was trusted again by Stella Jones in 2022 to remove two existing tanks, vertically stacked, weighing 157,000 lbs (78.5 tons) and 180,000 lbs (90 tons). Our teams also transported a replacement tank of 160,000 lbs (80 tons) from the manufacturing facility 20 km by road to its new permanent location.",
    "challenge": "A confined workspace, working at heights, and managing the weights and lengths of stacked tanks in a tight space, plus moving the new tank in one piece by road.",
    "solution": "Careful surveying of the workspace and tolerances, unified hydraulic equipment to ensure level lifts, custom engineering on the extraction and installation system, adjustments for working at heights, and a transporter engineered for the over-the-road move.",
    "figures": [
      {
        "value": "2",
        "label": "tanks removed"
      },
      {
        "value": "80 tons",
        "label": "new tank weight"
      },
      {
        "value": "110 ft",
        "label": "new tank length"
      },
      {
        "value": "20 km",
        "label": "by road"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "",
    "durationText": "2022",
    "heroImage": {
      "url": "/seed/portfolio/sj22-hero.webp",
      "alt": "The pressure vessel alongside the tanks at the Stella Jones site"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/sj22-1.webp",
        "alt": "The replacement tank on transporters beside the existing tanks"
      },
      {
        "url": "/seed/portfolio/sj22-2.webp",
        "alt": "The tank under the building canopy during the install"
      }
    ]
  },
  {
    "page": 8,
    "slug": "westshore-surge-bin-gallery-installation",
    "excerpt": "A 70-Foot Surge Bin, Moved In Four Modules",
    "body": "Nickel Bros provided heavy transport, marine logistics, and installation support for the Westshore Terminals Surge Bin Project from 2025 to 2026. Working with H&H Installations, our teams moved a 70-foot-tall surge bin in four modules, plus nine oversized gallery sections, from Duke Point in Nanaimo to Westshore Terminals in Delta, BC, navigating marine conditions and limited tidal windows within an active industrial terminal.",
    "challenge": "A 70-foot-tall surge bin in four modules and nine oversized gallery sections, about 600 tons in total, had to move through multiple stages of handling and transport. Limited tidal windows, changing weather and marine conditions, and an active industrial terminal with rail and construction operations all shaped the work.",
    "solution": "We built an integrated logistics and execution plan covering ship offloading, temporary storage, marine transportation, and on-site handling. Barge loading followed tidal predictions and terminal schedules; SPMTs and our heavy-duty tractor handled the roll-on, and phased delivery kept interference with the terminal and construction work to a minimum.",
    "figures": [
      {
        "value": "600",
        "label": "tons total cargo (approx.)"
      },
      {
        "value": "9",
        "label": "gallery sections"
      },
      {
        "value": "70 ft",
        "label": "surge bin height"
      },
      {
        "value": "2025 to 2026",
        "label": "Nanaimo to Delta, BC"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "Westshore Terminals, Delta, BC",
    "durationText": "2025 to 2026",
    "heroImage": {
      "url": "/seed/portfolio/wsb-hero.webp",
      "alt": "A surge bin module on transporters at the terminal"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/wsb-1.webp",
        "alt": "A surge bin module raised clear during handling"
      },
      {
        "url": "/seed/portfolio/wsb-2.webp",
        "alt": "A gallery section on transporters at Westshore Terminals"
      }
    ]
  },
  {
    "page": 9,
    "slug": "polaris-minerals-shiploader",
    "excerpt": "A 360-Ton Shiploader, Delivered Offshore Near Port McNeil",
    "body": "Nickel Bros transported this massive structure, 280 feet long, 80 feet tall, and 360 tons, by land and sea from Sidney, BC, to one mile offshore near Port McNeil in Northern British Columbia. The shiploader was moved and installed over 300 miles from its origin.",
    "challenge": "The offshore destination, severe weather conditions, and the physical size of the structure.",
    "solution": "Meticulous planning and engineering to move and install the shiploader, with land and marine transport engineered around the route, the offshore destination, and severe weather.",
    "figures": [
      {
        "value": "360",
        "label": "tons"
      },
      {
        "value": "280 ft",
        "label": "long"
      },
      {
        "value": "80 ft",
        "label": "tall"
      },
      {
        "value": "300+ miles",
        "label": "from origin"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "Sidney, BC, to Port McNeil, BC",
    "durationText": "2006",
    "heroImage": {
      "url": "/seed/portfolio/pms-hero.webp",
      "alt": "The shiploader on its barge alongside the shore"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/pms-1.webp",
        "alt": "The shiploader under the crane barge offshore"
      },
      {
        "url": "/seed/portfolio/pms-2.webp",
        "alt": "The shiploader on transporters at the yard"
      }
    ],
    "year": 2006
  },
  {
    "page": 10,
    "slug": "concord-pacific-high-rise-units",
    "excerpt": "A Glass Building, Moved Three Times Without A Broken Pane",
    "body": "Between 2000 and 2006, Nickel Bros moved concrete and glass high-rise units for Concord Pacific at False Creek in Vancouver, BC. Because these structures featured large, fragile glass walls, we used precision loading techniques to ensure a smooth transition between land and barge.",
    "challenge": "Concrete and glass structures with large, fragile glass walls had to move between land and barge without damage.",
    "solution": "Precision loading techniques ensured a smooth transition between land and barge. One glass building was moved three times without a single broken pane.",
    "figures": [
      {
        "value": "3",
        "label": "moves of one glass building"
      },
      {
        "value": "0",
        "label": "broken panes"
      },
      {
        "value": "2000 to 2006",
        "label": "project years"
      },
      {
        "value": "Vancouver, BC",
        "label": "False Creek"
      }
    ],
    "sector": "Construction",
    "location": "False Creek, Vancouver, BC",
    "durationText": "2000 to 2006",
    "heroImage": {
      "url": "/seed/portfolio/cph-hero.webp",
      "alt": "A high-rise unit on the barge at False Creek"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/cph-1.webp",
        "alt": "A glass unit rolling onto the barge over the ramp"
      },
      {
        "url": "/seed/portfolio/cph-2.webp",
        "alt": "The loaded barge under tow past the False Creek shoreline"
      }
    ]
  },
  {
    "page": 11,
    "slug": "united-engineering-quinsam-shiploader",
    "excerpt": "A 230-Ton Shiploader, Jacked, Slid And Barged",
    "body": "In 2022, Nickel Bros was trusted by United Engineering to plan and execute the delivery of a shiploader from Campbell River, BC, to Saltery Bay, BC. Our engineering teams created a transport solution that was mindful of the multiple jurisdictions and the final installation requirements. After engineering and preparation of a custom transporter, we mobilized the 460,000 lb (230 tons) shiploader by jack and slide onto the transporter and set up ramps for the ro-ro barging phase.",
    "challenge": "Limited drawings and data were available; the unit was fastened and bolted to its foundation, and loading and offloading sites depended on the tides.",
    "solution": "We built extra capacity into the system to handle any weight increase, used specialty cutting equipment and crews to separate the structure from its foundation, planned around the tides and delivery timelines carefully, and improved the bulkhead for a smoother barge-to-land transition during offload.",
    "figures": [
      {
        "value": "230",
        "label": "tons"
      },
      {
        "value": "95 ft",
        "label": "shiploader length"
      },
      {
        "value": "80 km",
        "label": "transport distance"
      },
      {
        "value": "Q2 2022",
        "label": "Campbell River to Saltery Bay, BC"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "Campbell River to Saltery Bay, BC",
    "durationText": "2022",
    "heroImage": {
      "url": "/seed/portfolio/ueq-hero.webp",
      "alt": "The shiploader jacked up on its transporter in the shop"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/ueq-1.webp",
        "alt": "The shiploader on the transporter at the water's edge"
      },
      {
        "url": "/seed/portfolio/ueq-2.webp",
        "alt": "The shiploader beside the crane before loading"
      }
    ],
    "year": 2022
  },
  {
    "page": 12,
    "slug": "united-engineering-kltp-platforms",
    "excerpt": "A 105-Ton Platform And A 97-Ton Intake Screen, Moved To Barge",
    "body": "In 2022, Nickel Bros moved a 105-ton platform and a 97-ton intake screen for the United Engineering KLTP project. The equipment was relocated from the United Engineering shop near Pat Bay, BC, to a barge.",
    "challenge": "A 105-ton platform and a 97-ton intake screen had to move from the United Engineering shop near Pat Bay, BC, to a barge.",
    "solution": "Nickel Bros relocated the platform and the intake screen from the shop to the barge.",
    "figures": [
      {
        "value": "105",
        "label": "tons, platform"
      },
      {
        "value": "97",
        "label": "tons, intake screen"
      },
      {
        "value": "2",
        "label": "pieces of equipment"
      },
      {
        "value": "2022",
        "label": "Pat Bay, BC"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "Pat Bay, BC",
    "durationText": "2022",
    "heroImage": {
      "url": "/seed/portfolio/uek-hero.webp",
      "alt": "The platform on transporters outside the United Engineering shop"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/uek-1.webp",
        "alt": "The platform structure loaded for the move to the barge"
      },
      {
        "url": "/seed/portfolio/uek-2.webp",
        "alt": "The intake screen on its transporter"
      }
    ]
  },
  {
    "page": 13,
    "slug": "bc-pulp-and-paper-green-energy-project",
    "excerpt": "Five Key Pieces, Delivered And Installed For A Green-Energy Project",
    "body": "Nickel Bros Industrial participated in a $13 million green-energy project for a BC pulp and paper mill, transporting, delivering, and installing five key pieces of project cargo. The mill will produce low-carbon electricity and be one of the cleanest waste wood cogeneration projects anywhere in Canada.",
    "challenge": "Five key pieces of project cargo had to be received from the manufacturer through two separate ports of entry, moved by heavy barge to a remote coastal site, and installed on an elevated platform.",
    "solution": "Creative planning and logistics from Nickel Bros. The pieces were offloaded and hoisted 25 feet up to an elevated platform, then installed 75 feet using our jack and slide systems.",
    "figures": [
      {
        "value": "5",
        "label": "pieces of project cargo"
      },
      {
        "value": "$13M",
        "label": "green-energy project"
      },
      {
        "value": "25 ft",
        "label": "hoisted to the elevated platform"
      },
      {
        "value": "75 ft",
        "label": "jack and slide installation"
      }
    ],
    "sector": "Pulp & Paper",
    "location": "",
    "durationText": "",
    "heroImage": {
      "url": "/seed/portfolio/bpp-hero.webp",
      "alt": "Project cargo set down at the mill"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/bpp-1.webp",
        "alt": "A crane lifting a piece into the mill building"
      },
      {
        "url": "/seed/portfolio/bpp-2.webp",
        "alt": "The installed equipment on its platform inside the mill"
      }
    ],
    "client": "BC Pulp & Paper Mill"
  },
  {
    "page": 14,
    "slug": "thailand-and-china-to-grande-prairie-alberta",
    "excerpt": "Setting Heavy Road Transport Records For A $122 Million Project",
    "body": "Nickel Bros Industrial, acting as general contractor, set heavy road transportation records during the heavy transport of twenty-three individual project cargo pieces, shipped from Thailand and China and transported by road from Lewiston, Idaho, to Grande Prairie, Alberta. The 23 pieces were the final addition to a $122 million clean energy upgrade. This high-efficiency evaporator system is able to gather an additional 100,000 pounds of steam per hour.",
    "challenge": "23 pieces, each 180 feet long, 23 feet wide, and 23 feet high and weighing 260 tons, had to travel by road from Lewiston, Idaho, to Grande Prairie, Alberta, through high-density population centers.",
    "solution": "We negotiated with permitting officials, created a route through high-density population centers, and engineered specialized transport systems for the mega loads. The project was completed ahead of schedule and on budget.",
    "figures": [
      {
        "value": "23",
        "label": "pieces"
      },
      {
        "value": "260 tons",
        "label": "each"
      },
      {
        "value": "180 ft",
        "label": "long, each"
      },
      {
        "value": "$122M",
        "label": "clean energy upgrade"
      }
    ],
    "sector": "Pulp & Paper",
    "location": "Thailand and China to Grande Prairie, AB",
    "durationText": "2011",
    "heroImage": {
      "url": "/seed/portfolio/tcgp-hero.webp",
      "alt": "Evaporator sections on the barge on the river"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/tcgp-1.webp",
        "alt": "The sections alongside the tug on the river"
      },
      {
        "url": "/seed/portfolio/tcgp-2.webp",
        "alt": "A wrapped section being lifted from the ship"
      }
    ]
  },
  {
    "page": 15,
    "slug": "copper-mine-expansion-electrical-buildings",
    "excerpt": "27 Electrical Buildings, Moved Over 500 Kilometers To A Remote Mine Site",
    "body": "As part of a $100 million copper mine expansion project, Nickel Bros Industrial transported 27 electrical buildings over 500 kilometers, directly from the manufacturer to the remote mine site. The largest building measured 53 feet long, 25 feet wide, and 16 feet 10 inches high.",
    "challenge": "Off-road conditions, over-dimensional pieces, and an elevation installation all added different levels of complexity to the project.",
    "solution": "Heavy transport, heavy lift, and installation. The largest building was hoisted sixty feet up to an elevated platform and installed horizontally 110 feet using Nickel Bros Industrial jack and slide equipment.",
    "figures": [
      {
        "value": "27",
        "label": "electrical buildings"
      },
      {
        "value": "500+ km",
        "label": "manufacturer to mine site"
      },
      {
        "value": "60 ft",
        "label": "hoist to elevated platform"
      },
      {
        "value": "$100M",
        "label": "copper mine expansion"
      }
    ],
    "sector": "Mining & Forestry",
    "location": "",
    "durationText": "",
    "heroImage": {
      "url": "/seed/portfolio/cme-hero.webp",
      "alt": "An electrical building on transporters at the mine site"
    },
    "gallery": [
      {
        "url": "/seed/portfolio/cme-1.webp",
        "alt": "A building being hoisted to the elevated platform"
      },
      {
        "url": "/seed/portfolio/cme-2.webp",
        "alt": "The building set against the structure during installation"
      }
    ],
    "client": "Copper Mine Expansion Client"
  }
];

async function main() {
  const uri = process.env.MONGO_URI;
  if (!uri) throw new Error('MONGO_URI is not set');

  await mongoose.connect(uri);
  const projects = mongoose.connection.collection('projects');

  let written = 0;
  for (const project of PROJECTS) {
    const found = await projects.findOne({ slug: project.slug });
    if (!found) {
      console.log('missing  ', project.slug, '- skipped');
      continue;
    }

    const set = {
      excerpt: local(project.excerpt),
      body: local(project.body),
      challenge: local(project.challenge),
      solution: local(project.solution),
      customFields: project.figures,
      durationText: project.durationText,
      heroImage: file(project.heroImage),
      gallery: project.gallery.map(file),
      updatedAt: new Date(),
    };
    /* Only where the drawing names one; an empty line in the drawing
       is not a reason to wipe what the record already carries. */
    if (project.location) set.location = project.location;
    if (project.client) set.client = project.client;
    if (project.sector) set.sector = project.sector;
    if (project.year) set.year = project.year;

    const { modifiedCount } = await projects.updateOne({ _id: found._id }, { $set: set });
    written += modifiedCount;
    console.log(
      modifiedCount ? 'updated  ' : 'unchanged',
      'page ' + String(project.page).padStart(2),
      found.title?.en ?? project.slug
    );
  }

  console.log('records changed:', written, 'of', PROJECTS.length);
  console.log('published projects in all:', await projects.countDocuments({ status: 'published' }));

  await mongoose.disconnect();
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
