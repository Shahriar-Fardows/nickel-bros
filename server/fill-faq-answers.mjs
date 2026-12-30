/*
 * Stand-in answers for the questions that have none.
 *
 * The home page's accordion was published with two industrial questions
 * whose answers were never written, and with nothing at all on the
 * residential side — so pressing Residential showed "No questions for
 * this side of the business yet" on the live site.
 *
 * Nothing here is new information. Every answer restates something the
 * site already publishes: the year, the number of moves, the offices in
 * the footer and the services in the menus. They are placeholders until
 * the client's own wording arrives, which is why none of them carries a
 * figure, a price or a timescale the site does not already stand behind.
 *
 *   node fill-faq-answers.mjs [--dry]
 *
 * It only fills what is empty, so running it after the real answers are
 * in changes nothing.
 */

import 'dotenv/config';
import dns from 'node:dns';
import mongoose from 'mongoose';

/* This machine's resolver refuses the SRV lookup; that one goes out to
   a resolver that answers it. */
dns.setServers(['8.8.8.8', '1.1.1.1', ...dns.getServers()]);

import Page from './src/models/Page.js';

const dry = process.argv.includes('--dry');

const PATH = '/';

/** Answers for questions already on the page, matched on the question. */
const ANSWERS = {
  'How experienced is your team?':
    'Nickel Bros has been moving structures since 1956, and more than 10,000 moves stand behind the way we work today. Crews and engineers plan each job together, so the people lifting the load are the people who worked out how it would be lifted.',
  'How do I get started?':
    'Tell us what needs moving, where it is now and where it has to end up, and roughly what it weighs. Use the enquiry form on the Industrial page or call 1-866-920-BROS. The earlier we are in the conversation, the more options there are.',
};

/** The side that had nothing on it at all. */
const RESIDENTIAL = [
  {
    question: 'What is a recycled home?',
    answer:
      'A house that would otherwise be demolished, lifted off its foundation and moved to new land instead. The building keeps its structure, its materials and its character, and the land it came from is cleared for whatever is being built there.',
    side: 'residential',
  },
  {
    question: 'Can my house be moved?',
    answer:
      'Most houses can be, and the answer turns on the route rather than the building: its width against the roads, the clearances along the way, and what is waiting at the other end. We look at all three before saying yes.',
    side: 'residential',
  },
  {
    question: 'What else do you do besides moving a house?',
    answer:
      'House lifting and raising, heritage building relocation, and consulting and engineering for projects where the move is one part of a larger job. We also sell homes that are ready for delivery to your own land.',
    side: 'residential',
  },
  {
    question: 'Where do you work?',
    answer:
      'From our offices in Maple Ridge, Nanaimo and Everett, we serve British Columbia, Vancouver Island, the surrounding islands and Washington State.',
    side: 'residential',
  },
];

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  const page = await Page.findOne({ path: PATH });
  if (!page) throw new Error(`No page at ${PATH}`);

  const section = page.sections.find((s) => s.type === 'faq_accordion');
  if (!section) throw new Error('No FAQ on that page');

  const questions = [...(section.data?.questions ?? [])];
  const filled = [];

  questions.forEach((row, index) => {
    const answer = ANSWERS[row.question];
    if (answer && !String(row.answer ?? '').trim()) {
      questions[index] = { ...row, answer };
      filled.push(row.question);
    }
  });

  const hasResidential = questions.some((row) => row.side === 'residential');
  if (!hasResidential) {
    questions.push(...RESIDENTIAL);
    filled.push(`${RESIDENTIAL.length} residential questions`);
  }

  if (!filled.length) {
    console.log('nothing empty — left alone');
    await mongoose.disconnect();
    return;
  }

  if (dry) {
    console.log('would fill:');
    filled.forEach((what) => console.log(' ', what));
    await mongoose.disconnect();
    return;
  }

  section.data = { ...section.data, questions };
  page.markModified('sections');
  await page.save();

  console.log('filled:');
  filled.forEach((what) => console.log(' ', what));
  console.log('questions now:', questions.length);

  await mongoose.disconnect();
};

run().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
