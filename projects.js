// The edition number identifies the line drawing independently of display order.
window.PORTFOLIO_PROJECTS = [
  {
    slug: "smart-course-planner", artwork: "05", accent: "violet",
    title: "Smart Course Planner", year: "2026", category: "Data & systems",
    type: "Undergraduate capstone", format: "Full-stack application",
    caption: "Degree planning & timetable checks",
    collection: "Thesis screenshots", start: 0,
    pages: [
      ["assets/originals/planner-33.png", "Course simulation", "Students can try a course in the right panel before adding it to their timetable. The original Chinese interface shows 29 courses open for registration."],
      ["assets/originals/planner-39.png", "Course comparison", "The selection panel narrows the course list to a shortlist for comparison."],
      ["assets/originals/planner-35.png", "Weekly timetable", "The calendar places sections in their teaching periods so students can spot a clash."],
      ["assets/originals/planner-34.png", "Registration risks", "The warning screen groups issues that need attention before enrollment."],
      ["assets/originals/planner-37.png", "Degree progress", "The planner matches completed credits to the requirements for the student’s program."],
      ["assets/originals/planner-67.png", "Scheduling rules", "On the administrative side, an editor defines the weeks, day and periods for a section."]
    ],
    subtitle: "A course planner that flags timetable conflicts and shows which requirements a class could satisfy.",
    question: "Can I take this class and still stay on track?",
    summary: "A student can find an open seat, read great reviews and still pick a class that overlaps a lab. For my computer science capstone, I built a student planner and an administrative workspace that share the same course records. Students can see what a choice would change before they register.",
    role: "I designed the two workspaces, modeled the course and enrollment rules, and implemented the planning flow. I also documented the system and its tests in my thesis.",
    tools: "Vue 3, Element Plus, Spring Boot 3, MySQL 8 and Redis",
    exhibit: ["Try a schedule change", "Choose a section of Applied Statistics. The student already has a programming lab on Tuesday.", "English reconstruction of the planning flow in chapter 4 of my thesis. The course names, credits and times are examples."],
    note: ["How do the two workspaces connect?", "When a user signs in, the client requests the menu for that role. A page registry connects each menu entry to a Vue component. I separated the student timetable and warning screens from the administrative scheduling screen. When a user opens a link for the other role, the router sends them back to their own workspace. This navigation check is separate from server authorization."],
    story: [
      ["Start with the degree", "A list of available courses gives every student the same starting point. I wanted the first screen to answer a more personal question. Which requirements are still open, given the courses I have already passed?"],
      ["Connect both sides", "Administrators maintain program requirements, sections and registration windows. The student view combines those records with grades and the current schedule to flag overlapping classes, scarce seats and a heavy workload."],
      ["Explain the warning", "A time conflict needs two course names and a time slot. A degree gap needs the relevant requirement. I kept those details visible alongside AI suggestions so students can check the reason for a recommendation."]
    ],
    details: ["Student planning", "Course administration", "Rule-based checks"],
    credit: "Individual computer science graduation project. The original screens are from chapter 4 of my thesis. The interactive example runs locally with sample records."
  },
  {
    slug: "campus-homes", artwork: "01", accent: "lime",
    title: "Campus Homes", year: "2026", category: "Data & systems",
    type: "Individual coursework", format: "Interactive website",
    caption: "35,442 sales across 18 towns",
    collection: "Website screenshots", start: 0,
    pages: [
      ["assets/originals/homes-start.jpg", "Campus Homes", "The landing page introduces 35,442 recorded sales and links to the findings and the interactive workbench."],
      ["assets/originals/homes-chart.png", "Median prices by city", "The ranked chart puts Davis first at $889,000, based on 941 qualifying sales."],
      ["assets/originals/homes-map.png", "Map and comparison", "The map reflects the active filters. The comparison on the right shows the medians and sample sizes for Champaign and Urbana."]
    ],
    subtitle: "An interactive guide to home prices and sales activity across 18 college towns.",
    question: "What changes across a city line?",
    summary: "Champaign and Urbana share a university. In the course data, a typical sale in Champaign was $10,100 higher. The two cities also had very different numbers of sales. I built a way to see both parts of the comparison at once.",
    role: "I defined the price and volume measures, checked the summaries against the source records and built the map, sortable table and two-town comparison.",
    tools: "Python, JavaScript, HTML and CSS",
    exhibit: ["Compare two towns", "Choose any two places. The bars share a scale from zero to the highest median in the dataset.", "The ACCY 593 dataset covers completed sales. I used the Part 2 price range of $10,000 to $5,000,000 inclusive. All completed sales count toward volume."],
    note: ["How can the two sample sizes differ?", "In Champaign, one of 2,286 sales fell outside the price window. In Urbana, all 1,131 sales qualified. Sorting each town’s qualifying prices gives medians of $240,000 and $229,900. To show the middle half, I calculated the 25th and 75th percentiles with linear interpolation."],
    story: [
      ["Keep the towns distinct", "The dataset covers 11 campus areas. Combining Champaign, Urbana and Savoy into one figure would hide the spread within the Illinois campus area. I kept a separate record for each town."],
      ["Count twice", "I counted all 35,442 completed sales for market activity. For prices, I excluded 40 sales below $10,000 and 31 above $5 million. In Champaign, that leaves 2,285 prices from 2,286 sales."],
      ["Make the spread visible", "The middle half of recorded prices gives context to the median. Two towns with similar medians can have very different ranges. These figures describe the homes that sold and cannot determine the value of an individual house."]
    ],
    details: ["35,442 sales", "35,371 qualifying prices", "18 towns"],
    link: "https://eroer6.github.io/campustown-home-sales/part2.html",
    repo: "https://github.com/ERoer6/campustown-home-sales",
    credit: "Individual website project for ACCY 593 at Illinois. I worked with a coding agent on the analysis and interface. The University of Illinois–Deloitte Foundation Center for Business Emerging Technologies supplied the College-Town Home Sales dataset, version 1.0 (2026)."
  },
  {
    slug: "forge-poster", aliases: ["forge-film"], artwork: "07", accent: "coral",
    title: "FORGE", year: "2026", category: "Design & storytelling",
    type: "Team project", format: "Prototype, poster and film",
    caption: "Play demo · 1:53 · English captions",
    collection: "Film & poster", start: 0,
    pages: [
      ["assets/originals/forge-hd.png", "Prototype demo", "1:53 · English AI narration and captions. See how FORGE verifies Camera B’s mass and flags the missing flight test."],
      ["assets/originals/poster-1.jpg", "Engineering poster", "Follow the camera change from the source documents through the checks that determine whether an answer is supported."]
    ],
    video: "assets/forge-narrated-en.mp4",
    transcript: [
      [0.55, "This is Forge's engineering question answering prototype, built with APN"],
      [6.55, "A camera swap can change how a drone performs. Missing tests make that impact hard to predict."],
      [13.52, "The assistant shows the evidence behind its answers and calls out what's missing."],
      [19.6, "Let's start with a question the records can answer. What is the mass of Camera B?"],
      [30.55, "The system finds a supported answer: 1.3 kg."],
      [39.3, "Click the citation to check page one of the original camera specification."],
      [49.7, "Now let's ask a different question. How much flight time would the new camera cost?"],
      [59.45, "The system marks the answer as partial. It can describe the available evidence, but it can't quantify the flight-time reduction."],
      [70.0, "It also names what's missing, including a flight test for Configuration B."],
      [78.95, "Engineers can check a supported answer, or see what they still need."],
      [85.0, "The prototype reads project records, links facts to sources, and uses code for calculations."],
      [93.0, "The Forge team brings together students in artificial intelligence, computer science, and business analytics."],
      [105.4, "Thanks for watching. You can find the team and our contact details here."]
    ],
    subtitle: "A drone camera swap shows when an engineering assistant has enough evidence to answer.",
    question: "What does a heavier camera change?",
    summary: "An engineer replacing a drone camera might ask two questions in the same breath. How much heavier will the drone be? How many minutes of flight will it lose? We built our demonstration around the difference between those questions.",
    role: "I worked on checking the data extracted from engineering documents. I tested what happened when a value disappeared, a decimal moved or the text recognition was uncertain. I helped turn the camera comparison into a visual explanation.",
    tools: "Python, PDF and JSON extraction, verification reports",
    exhibit: ["Ask about the camera swap", "Use the same two camera records to ask two different questions.", "An additional calculation using the poster’s camera specifications. Answers follow the evidence in the example and do not call a live model."],
    note: ["What did the extraction checks catch?", "In one test I removed a camera’s mass row and left the number in the table text. The page and table checks still passed, but the field check reported the missing mass. A reviewer could then go straight to the source row. This is why the check needs a field name, unit and location as well as a number."],
    story: [
      ["Read the right field", "A number can appear several times in a document. A search for 1.30 might succeed even if the extraction skipped the camera mass row. I checked the value in its original context."],
      ["Test failure cases", "On copies of the extracted records, I removed a mass field, changed 1.3 to 13 and lowered the recognition confidence. These tests separate missing evidence, incorrect values and values that need human review."],
      ["Show the stopping point", "The two verified masses let us calculate the weight change. A flight-time estimate needs a comparable endurance test or a validated model. In the film, the assistant cites page one of the specification for Camera B’s 1.30 kg mass. When asked about flight time, it identifies the missing test for Configuration B and leaves the change in minutes unresolved."]
    ],
    details: ["2 camera records", "+0.45 kg", "Flight time unresolved"],
    credit: "Chicago LEAD project with All Purpose Networks. I worked with Rohan Mangatt, Sai Charan Guntupalli and Vijay Pratap Singh. The prototype, poster and film are collaborative work. My verification checks address extraction quality. They do not certify aircraft performance."
  },
  {
    slug: "an1-presentation", artwork: "04", accent: "orange",
    title: "California EV Charging", year: "2026", category: "Design & storytelling",
    type: "Team coursework", format: "Data presentation",
    caption: "58 counties · Final presentation",
    collection: "Final presentation", start: 0,
    deck: "assets/originals/ev-final.pdf",
    pages: [
      ["assets/originals/ev-final-1.png", "EV charging expansion in California", "Our team screened 58 counties for a charging operator entering the California market."],
      ["assets/originals/ev-final-2.png", "Nine counties tied for first", "Contra Costa, Alameda and Orange led the nine counties with perfect scores when we broke the tie by vehicles per public port."],
      ["assets/originals/ev-final-3.png", "Why Sutter ranked 20th", "Sutter scored three points for vehicles per port and two for each remaining indicator. Applying the four weights gave it 2.40 out of 3."],
      ["assets/originals/ev-final-4.png", "One row per county", "We summarized each source before joining the four tables on the five-digit county code. This kept individual stations from multiplying vehicle counts."],
      ["assets/originals/ev-final-5.png", "My validation checks", "The Contra Costa example traces five inputs back to their source tables. After the missing housing field was restored, the checks found no discrepancies."],
      ["assets/originals/ev-final-6.png", "The fieldwork shortlist", "The inset locates Contra Costa and Alameda in the Bay Area. Orange is farther south. The next step is to check peak-hour use and drive times to potential sites."]
    ],
    subtitle: "How four indicators changed where a charging operator should look first.",
    question: "Why did the county with the most EVs per port finish 20th?",
    summary: "Sutter had 79.57 registered plug-in vehicles for every eligible public charging port. That ratio put it first on one measure. When we included vehicle density, traffic and housing, Sutter scored 2.40 out of 3. Contra Costa, Alameda and Orange each scored 3.00 and led our shortlist.",
    role: "I checked the team’s four source tables against both versions of the county warehouse. I also designed the presentation’s validation example so a reader could trace Contra Costa’s score back to the five inputs behind it.",
    tools: "SQL, Python, DuckDB and Jupyter",
    exhibit: ["Compare the rankings", "Switch between our weighted score and EVs per port for the five counties on slide 2. The numbers beside the county names show their statewide rank in the final model.", "The weighted score uses all 58 counties. Equal scores are ordered by unrounded EVs per port, then by county code. Port availability alone cannot tell us how long drivers wait."],
    note: ["How did we handle a ZIP area in two counties?", "We assigned each ZIP area to the county with the largest geographic overlap. If two areas tied, we used the smaller county code. We flagged unmatched stations. I would verify stations near a county boundary before a site visit."],
    story: [
      ["Build a fair comparison", "We counted eligible public ports and summarized registrations, traffic and housing for each county. Each indicator earned one, two or three points depending on where the county fell among the 58 counties."],
      ["Check the inputs", "A column check caught a missing multifamily housing field. After the fix, I verified all 58 county values against the source. The checks found no missing keys, duplicate keys or differences in the values we compared."],
      ["Narrow the search", "EVs per port and EVs per 1,000 housing units each carried 40% of the score. Traffic intensity and the share of multifamily housing each carried 10%. Nine counties earned 3.00. We used EVs per port to decide which three to investigate first."]
    ],
    details: ["58 counties", "4 indicators", "9 tied at 3.00"],
    credit: "BADM 554, DataBridge, AN1 Team 07. Jiayue Zhang, Nattacha Pensangon, Milly Cao and Yifan Wang. Team sources include vehicle registrations, public charging records, Caltrans traffic counts and county housing data. Codex helped draft the slides."
  },
  {
    slug: "retail-pricing", artwork: "03", accent: "sage",
    title: "Retail Pricing Analytics", year: "2026", category: "Data & systems",
    type: "Practicum coursework", format: "Data preparation",
    caption: "103,680 synthetic price rows",
    pair: "assets/originals/retail-pair.csv", guide: "assets/originals/retail-readme.txt",
    collection: "Synthetic pricing data", start: 0,
    distribution: "assets/price-gaps.csv",
    pages: [
      ["assets/price-gaps.svg", "City and rural prices", "I recalculated the gaps from my coursework CSV for this portfolio. Of 48,327 pairs with both prices, 39,563 had a higher rural price. I excluded 3,513 pairs missing both prices."]
    ],
    subtitle: "A price comparison across store types reveals how easily one sales total can get counted twice.",
    question: "When do two rows represent one sale total?",
    summary: "A retailer needs city and rural prices side by side. In the synthetic data, both rows also carry the same sales dollars. A simple sum across store types would double the reported revenue.",
    role: "I built an analysis table for my BADM 550 assignment, matched private-label products with national equivalents and documented how to aggregate volume safely. I checked every pair again for this portfolio.",
    tools: "Python, pandas, Colab and CSV",
    exhibit: ["Audit the total", "Switch between a direct sum and a total that counts each item, quarter and division once.", "Item 101632, Q1, division CV. Both rows come from the synthetic coursework export. No client transactions appear here."],
    note: ["What happens when sales are blank?", "Of 51,840 matched pairs, 45,939 had a sales amount and 5,901 had no amount in either row. Leaving those values missing preserves the distinction between an item with zero sales and one with no reported sales. If two amounts disagreed, I would flag that pair for review before summing."],
    story: [
      ["Match the product", "I kept product codes as text so leading zeros survived the import. Then I matched each eligible private-label item to a national product using the normalized comparison code, division and quarter."],
      ["Test the row structure", "All 51,840 item, quarter and division combinations had exactly two rows. Suggested retail prices differed in 43,226 pairs. The sales fields matched within every pair, including pairs where both values were missing."],
      ["Preserve both uses", "I kept both rows for price comparisons. For sales totals, I first checked the pair and took one shared value per group. I left missing amounts unreported. The two paths answer different business questions from one table."]
    ],
    details: ["103,680 rows", "51,840 pairs", "43,226 price differences"],
    credit: "Individual data preparation exercise within the BADM 550 AWG practicum. All aggregate checks here use the course’s synthetic data. The chart is a new analysis of the original export. The example uses the two rows for a single item."
  },
  {
    slug: "life-english", artwork: "08", accent: "ink",
    title: "Life English", year: "2026", category: "Data & systems",
    type: "Personal project", format: "Mobile app prototype",
    caption: "Everyday language practice",
    collection: "Prototype screenshots", start: 0, mobileStart: 3,
    pages: [
      ["assets/originals/life-review.png", "Daily review", "The review screen brings back a request from a restaurant visit. These are screenshots of the original Chinese-language prototype with a sample entry."],
      ["assets/originals/life-expression.png", "Finding the words", "A learner asks how to change a side dish. The app suggests a phrase and shows how to reuse the same pattern in other settings."],
      ["assets/originals/life-practice.png", "Speaking practice", "The learner can save the phrase and try using it in a follow-up conversation."],
      ["assets/originals/phone-review.png", "Mobile · Daily review", "A saved request comes back for review. The learner can try it before revealing the answer."],
      ["assets/originals/phone-expression.png", "Mobile · A reusable phrase", "One restaurant request becomes a pattern the learner can use to ask for other substitutions."],
      ["assets/originals/phone-practice.png", "Mobile · A follow-up question", "The server mentions an extra charge. The learner can try replying, ask for a hint or record a self-assessment."]
    ],
    subtitle: "A mobile notebook that turns a phrase from everyday life into a short recall exercise.",
    question: "Could I say it again tomorrow?",
    summary: "When I hear a useful expression, I often remember the situation better than the words. I designed Life English around that memory. A learner can save a phrase, return to the situation later and try speaking before seeing the answer.",
    role: "I defined the capture and review experience and built a working prototype with coding assistance. I chose three common situations for the first set of reusable expressions.",
    tools: "Vue 3, Capacitor, FastAPI and FSRS",
    exhibit: ["Try a recall card", "Pick a situation, think of a reply and reveal one natural way to say it. Rate your recall to practice another card.", "English adaptation of three templates in the prototype. Practice stays in this page. The full app uses FSRS to schedule future reviews."],
    note: ["What prevents a second tap from changing the schedule?", "The app checks whether a card is due before it accepts a rating. After a successful review the next due time changes. A repeated request for that same card can then be rejected. The exercise above stays in the browser so visitors can practice freely without changing any learner’s schedule."],
    story: [
      ["Save the situation", "Along with a phrase, the notebook stores the original sentence, source and intended use. Someone saving a menu item may only want to recognize it. A request for a substitution is something they may want to say."],
      ["Recall before reading", "The practice flow starts with the situation. Revealing the answer shows a phrase and a variation so the learner can see what stays constant when the setting changes."],
      ["Return at the right time", "In the app, four self-ratings update the next review through FSRS. A saved-only item stays out of the queue. I also added a check that prevents a repeated submission from scheduling the same review twice."]
    ],
    details: ["3 everyday situations", "4 recall ratings", "Spaced review"],
    credit: "Independent iPhone-first prototype built with coding assistance. The app uses the open-source py-fsrs scheduler. Example responses are curated templates. Speech scoring and an App Store release are outside this version."
  },
  {
    slug: "zillow-research", aliases: ["zillow-policy"], artwork: "02", accent: "blue",
    title: "Zillow Virtual Staging", year: "2026", category: "Research & strategy",
    type: "Team coursework", format: "Research and policy",
    caption: "A board proposal for AI staging",
    collection: "Final presentation", start: 1,
    pages: [
      ["assets/originals/zillow-1.jpg", "The board question", "Our team asks what Zillow should check before it expands virtual staging."],
      ["assets/originals/zillow-2.jpg", "Showcase adoption", "I charted Showcase’s share of new for-sale listings. The 5.4% figure describes the whole product."],
      ["assets/originals/zillow-3.jpg", "Engagement evidence", "I separated Zillow’s reported engagement for Showcase from the effect of any one feature."],
      ["assets/originals/zillow-4.jpg", "Risk disclosures", "The team counted words in sentences that mention AI risk across annual filings."],
      ["assets/originals/zillow-5.jpg", "Evidence gaps", "The scorecard distinguishes documented safeguards from measured outcomes."],
      ["assets/originals/zillow-6.jpg", "Checking the count", "Two counting methods provide a cross-check for the filing analysis."],
      ["assets/originals/zillow-7.jpg", "Board proposal", "Five proposed rules describe how the board could review staging outcomes."],
      ["assets/originals/zillow-8.jpg", "Testing the rules", "Two past cases put the proposed pause and correction rules to the test."],
      ["assets/originals/zillow-9.jpg", "Sources and disclosure", "The final slide records the team’s verification steps and AI disclosure."]
    ],
    policy: "assets/zillow-board-policy.pdf",
    subtitle: "A board proposal for checking what AI changes in real estate photographs.",
    question: "What can a board learn from a rise in listing views?",
    summary: "Zillow reported more views, saves and shares for Showcase listings. Virtual staging is one feature of that package. Before recommending a wider rollout, we wanted to know what the published numbers could tell us about the feature itself.",
    role: "I was responsible for the adoption and engagement slides. I built the adoption chart and staging timeline, prepared speaking notes and helped revise the final deck.",
    tools: "Shareholder letters, product disclosures and governance documents",
    exhibit: ["Read the engagement figures", "Choose a metric to compare a Showcase listing with a matched listing. The baseline of 100 is an index.", "Group 20 reviewed Zillow’s published Showcase comparison. Matched listings were similar in location, home type, price and size. Index values illustrate relative differences."],
    note: ["What would trigger a pause?", "Imagine a generated photo adds a window. In our proposal, a confirmed structural change blocks a new release. For a live image, the team would remove that view and restore the original. A systemic issue or a repeat defect from the same release would trigger escalation within 24 hours. A verified fix and documented approval would be required to restart."],
    story: [
      ["Put dates on the chart", "Across nine quarterly shareholder letters, Showcase adoption rose from nearly 1.5% to 5.4% of new US listings. Growth had already begun before the September 2025 launch of virtual staging."],
      ["Look for outcomes", "We found public descriptions of three of the five safeguards we checked. The reviewed documents gave no staging-specific outcome measures. A higher share count cannot tell us whether an image preserved every window."],
      ["Propose a release test", "We proposed reviewing 200 outputs across room types and clients before release. A confirmed material change would block release. A quarterly report would track complaints, confirmed defects and corrections per 1,000 staging sessions."]
    ],
    details: ["9 quarters", "3 of 5 checks documented", "200 proposed reviews"],
    credit: "BDI 513, Group 20. I worked with Yichun Guo, Yifan Dong, Zhehao Qian and Linrui Li on the evidence review and board proposal. The operating standards are our classroom recommendations. Zillow supplied the published product figures."
  },
  {
    slug: "inventory-research", artwork: "06", accent: "sage",
    title: "The Inventory Decision", year: "2026", category: "Research & strategy",
    type: "Individual writing", format: "Research paper",
    caption: "Small retailers in Durban",
    collection: "Research paper", start: 0,
    pages: [
      ["assets/originals/paper-2.png", "Page 2 · Introduction", "A small clothing store in Durban faces a decision about restocking. The paper opens with the information an owner would need."],
      ["assets/originals/paper-3.png", "Page 3 · The argument", "Why a sales trend needs to be read alongside stock on hand and the next delivery."],
      ["assets/originals/paper-4.png", "Page 4 · Evidence", "What the research can tell us about the decision in a small shop."],
      ["assets/originals/paper-5.png", "Page 5 · Record errors", "How the direction of an inventory error changes the risk of waiting."],
      ["assets/originals/paper-6.png", "Page 6 · Daily use", "What it takes to keep a dashboard useful when staff time is limited."],
      ["assets/originals/paper-7.png", "Page 7 · Applying the idea", "How a store could check whether the information helps someone make a decision."],
      ["assets/originals/paper-8.png", "Page 8 · Conclusion", "What still needs to be tested in stores."],
      ["assets/originals/paper-9.png", "Page 9 · References", "Sources cited in the paper."],
      ["assets/originals/paper-10.png", "Page 10 · References", "The remaining sources cited in the paper."]
    ],
    subtitle: "A research essay on what a clothing retailer should check before placing a repeat order.",
    question: "The dashboard says four shirts are left. Would you reorder?",
    summary: "The owner of a small clothing shop can lose a sale by waiting too long or tie up cash by buying too soon. My paper examines how a retailer in Durban could combine recent demand, a physical stock check and the timing of the next delivery.",
    role: "I reviewed research on small businesses, dashboard design and stock accuracy. I wrote two contrasting shirt examples to show how the same sales number can support different decisions.",
    tools: "Secondary research and scenario analysis",
    exhibit: ["One week, two stockrooms", "Both stores sold 18 shirts last week. Change the remaining stock and delivery time to see how the decision changes.", "Illustrative scenarios from my essay. The estimate assumes steady demand and rounds to one decimal place. The quantities are hypothetical."],
    note: ["Read an excerpt from the paper", "An imagined example shows why this comparison matters. Suppose a store sold 18 shirts of the same style and size last week. If 54 remain, the owner may be able to wait. If only four remain, the owner may need to order soon. These figures are invented to explain the decision, not results from a study. The stores have the same sales but different stock needs."],
    story: [
      ["Start with the owner", "Mavutha’s 2024 survey of 161 apparel business owners in Durban raised concerns about cost and data quality. I narrowed the question to one recurring task an owner could use to judge the value of a dashboard."],
      ["Question the count", "A low recorded balance may reflect strong demand, a late delivery entry or a counting error. When the record looks doubtful, my proposed process starts with a shelf check and a review of recent stock movements."],
      ["Test it in a shop", "The studies I reviewed do not establish that this process reduces stockouts in Durban. A local trial could record how often a shelf check changes an order and how much staff time it takes to keep the display useful."]
    ],
    details: ["Durban, South Africa", "Apparel retail", "Secondary research"],
    credit: "Individual ESL 515 research paper. I used ChatGPT for drafting and revision. I drew on Mavutha (2024) for local context, Hjelle and colleagues (2024) for dashboard design and DeHoratius and Raman (2008) for inventory accuracy."
  }
];
