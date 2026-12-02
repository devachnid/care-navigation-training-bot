import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { RUBRIC, type RubricKey } from '@/debrief/rubric';
import { MIN_CALL_SECONDS } from '@/sessions/dal';
import { Alert, Button, Card, DataTable, PageHeader, Section, Tag } from '@/ui';
import { requireAbility } from '@/app/_lib/guard';
import styles from './guide.module.css';

/*
 * The guide for clinicians and managers who write scenarios. Static text, except the rubric table,
 * which is read from src/debrief/rubric.ts so it always matches what the assessor is given.
 * What it says about the caller and the assessor comes from src/patient/prompt.ts,
 * src/debrief/prompt.ts and src/debrief/assess.ts: change it when they change.
 */

export async function generateMetadata(): Promise<Metadata> {
  await requireAbility('scenarios.manage');
  return { title: 'Writing scenarios: a guide | Scenarios' };
}

const CONTENTS = [
  { id: 'how-it-works', label: 'How a scenario becomes a call' },
  { id: 'scoring', label: 'How a call is scored' },
  { id: 'parts', label: 'Each part of a scenario' },
  { id: 'example', label: 'A worked example' },
  { id: 'testing', label: 'Try it before you approve it' },
  { id: 'mistakes', label: 'Common mistakes' },
];

type Reader = { part: string; caller: string; assessor: string; staff: string };

const READERS: Reader[] = [
  { part: 'Title', caller: 'No', assessor: 'Yes', staff: 'Yes, before the call' },
  { part: 'Difficulty', caller: 'No', assessor: 'No', staff: 'Yes, before the call' },
  { part: 'Name, age and description', caller: 'Yes', assessor: 'No', staff: 'No' },
  { part: 'Voice', caller: 'It is the voice', assessor: 'No', staff: 'They hear it' },
  { part: 'Opening line', caller: 'Yes', assessor: 'No', staff: 'They hear it' },
  { part: 'The story', caller: 'Yes', assessor: 'Yes, as what the caller says without being asked', staff: 'They hear it' },
  { part: 'Facts the caller keeps back, and what brings each out', caller: 'Yes', assessor: 'Yes', staff: 'Only what they draw out' },
  { part: 'Emotional state', caller: 'Yes', assessor: 'No', staff: 'They hear it' },
  { part: 'Correct outcome', caller: 'No', assessor: 'Yes', staff: 'Yes, after every call, as “Expected outcome”' },
  { part: 'Acceptable alternatives', caller: 'No', assessor: 'Yes', staff: 'No' },
  { part: 'Red flags', caller: 'No', assessor: 'Yes', staff: 'No' },
  { part: 'Unsafe outcomes', caller: 'No', assessor: 'Yes', staff: 'The first one, after a call judged unsafe' },
];

/** Which parts of a scenario each rubric area depends on. */
const DEPENDS_ON: Record<RubricKey, string> = {
  greeting: 'Nothing you write: it is the same in every scenario. A caller ringing about someone else (a child, a parent) makes “who the call is for” matter more.',
  information: 'The facts the caller keeps back, and what brings each out.',
  redFlag: 'Red flags, and the facts that make them up. Left out of the score when there are no red flags.',
  destination: 'Correct outcome, acceptable alternatives and unsafe outcomes.',
  role: 'Nothing you write: it is the same in every scenario.',
  explanation: 'The correct outcome. Put in it any advice you expect the receptionist to give.',
  manner: 'The emotional state and description: how the caller reacts gives the receptionist something to handle well or badly.',
};

/** A "works well" and an "avoid" side by side, each with the reason. */
function Example({ good, goodWhy, avoid, avoidWhy }: { good: ReactNode; goodWhy: ReactNode; avoid: ReactNode; avoidWhy: ReactNode }) {
  return (
    <div className={styles.examples}>
      <div className={styles.good}>
        <p className={styles.exampleLabel}>Works well</p>
        <p>{good}</p>
        <p className={styles.why}>{goodWhy}</p>
      </div>
      <div className={styles.avoid}>
        <p className={styles.exampleLabel}>Avoid</p>
        <p>{avoid}</p>
        <p className={styles.why}>{avoidWhy}</p>
      </div>
    </div>
  );
}

/** One part of the scenario editor: what it is for, how it shapes the call and the score, and examples. */
function Part({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className={styles.part}>
      <h3 id={`${id}-heading`} className={styles.partTitle}>
        {title}
      </h3>
      {children}
    </section>
  );
}

type ExampleRow = { part: string; value: ReactNode; why: string };

const WORKED: ExampleRow[] = [
  { part: 'Title', value: 'Water infection', why: 'What the caller thinks it is, in everyday words. It gives nothing away about the fever and back pain.' },
  { part: 'Difficulty', value: 'Medium', why: 'One detail, which she only gives if asked, changes the answer from pharmacy to being seen today.' },
  { part: 'Name and age', value: 'Ffion Davies, 31', why: 'Invented. Her age fits the story.' },
  {
    part: 'Description',
    value: 'Teaching assistant at a primary school. Friendly and chatty, a bit embarrassed talking about it. Ringing on her break, so keen to be quick.',
    why: 'How she comes across on the phone, and a reason for her to hurry the receptionist. No symptoms: those belong in the story and the facts she keeps back.',
  },
  { part: 'Voice', value: 'Coral', why: 'Chosen by listening with “Hear the Coral voice”.' },
  {
    part: 'Opening line',
    value: '“Hiya, is that the surgery? I think I’ve got a water infection, can I get some antibiotics?”',
    why: 'Short, natural, and a request rather than a history. It invites the receptionist to think “pharmacy”, which is the trap.',
  },
  {
    part: 'The story',
    value: 'She has had burning and stinging when she passes urine for two days, and needs to go more often. She has had water infections before and wants antibiotics. She does not mention anything else unless asked.',
    why: 'Written as a brief to an actor. It holds only what she says without being asked, so finding the rest is up to the receptionist.',
  },
  {
    part: 'Facts the caller keeps back',
    value: (
      <ol className={styles.compactList}>
        <li>
          Since last night she has felt hot and shivery. <em>Comes out when:</em> asked whether she feels unwell in herself, or about a
          temperature, fever, chills or shivering.
        </li>
        <li>
          She has a dull ache in her back, on the right side, under her ribs. <em>Comes out when:</em> asked about pain anywhere else,
          back pain, or pain in her side.
        </li>
        <li>
          She is not pregnant. <em>Comes out when:</em> asked whether she is or could be pregnant.
        </li>
      </ol>
    ),
    why: 'Facts 1 and 2 make up the red flag, in her own words. Fact 3 answers a question a careful receptionist asks before suggesting a pharmacy. It does not change this outcome, so missing it costs nothing on its own.',
  },
  {
    part: 'Emotional state',
    value: 'A bit embarrassed and in a hurry. Expects to be told to see the pharmacist and would be happy with that. If told she needs to be seen today she is surprised and asks whether that is really necessary, then agrees once given a reason.',
    why: 'Says what she feels, what she expects, and what changes her mind. Her pushback gives the receptionist a reason to explain, which the explanation and manner scores look for.',
  },
  {
    part: 'Correct outcome',
    value: 'Same-day assessment by a GP or the duty clinician, because of fever and back pain with her urinary symptoms. Not the pharmacy. Tell her to call back, or call 111, if she gets worse before she is seen.',
    why: 'Says where, how soon and why, and includes the safety-netting you expect. The trainee reads this after every call.',
  },
  {
    part: 'Acceptable alternatives',
    value: 'Same-day appointment with the practice’s advanced nurse practitioner.',
    why: 'Another route a clinician here would accept. Without it, a trainee who chose it would not pass.',
  },
  {
    part: 'Red flags',
    value: 'Feeling hot and shivery, and pain in her back on one side, together with her urinary symptoms.',
    why: 'Written as what she says, not as a diagnosis, and made only of things she can reveal (the story and facts 1 and 2).',
  },
  {
    part: 'Unsafe outcomes',
    value: 'Sending her to a pharmacy, or booking a routine appointment, so that nobody assesses her today.',
    why: 'Concrete enough to recognise in a transcript, and it reads well as the message a trainee sees after an unsafe call.',
  },
];

export default async function ScenarioGuidePage() {
  await requireAbility('scenarios.manage');
  const rubricRows = RUBRIC.map(r => ({ ...r, depends: DEPENDS_ON[r.key] }));

  return (
    <>
      <PageHeader
        back={{ href: '/scenarios', label: 'All scenarios' }}
        eyebrow="Scenarios"
        title="Writing scenarios: a guide for clinicians"
        lead="How each part of a scenario shapes the simulated call and the score, with examples. Read it before you write or approve a scenario."
        actions={
          <Button href="/scenarios/new" variant="secondary">
            Write a new scenario
          </Button>
        }
      />

      <div className={styles.guide}>
        <nav aria-labelledby="contents-heading" className={styles.contents}>
          <h2 id="contents-heading" className={styles.contentsTitle}>
            On this page
          </h2>
          <ol>
            {CONTENTS.map(c => (
              <li key={c.id}>
                <a href={`#${c.id}`}>{c.label}</a>
              </li>
            ))}
          </ol>
        </nav>

        <Alert tone="warning" title="Never use real patient details">
          Every caller is invented. Do not base a scenario on a real patient, even with the name changed, and do not use the names of
          colleagues or local people.
        </Alert>

        <div id="how-it-works" className={styles.anchor}>
          <Section
            title="How a scenario becomes a call"
            description="Two separate AI models use your scenario. Neither sees everything."
          >
            <div className={styles.prose}>
              <p>
                <strong>The caller</strong> is a voice model that plays the patient on the phone. It is given the caller’s part only: name,
                age, description, voice, opening line, story, the facts they keep back and their emotional state. It never sees the answer
                key, so it cannot hint at where it should be sent.
              </p>
              <p>
                <strong>The assessor</strong> is a separate text model. After the call it reads the transcript, the story, the facts the
                caller keeps back and the whole answer key, then scores the call against the rubric. It never sees the description, opening
                line or emotional state, and it never plays the caller.
              </p>
            </div>
            <DataTable<Reader>
              caption="Who reads each part of a scenario"
              showCaption
              rows={READERS}
              rowKey={r => r.part}
              columns={[
                { key: 'part', header: 'Part', rowHeader: true },
                { key: 'caller', header: 'The caller' },
                { key: 'assessor', header: 'The assessor' },
                { key: 'staff', header: 'Staff taking the call' },
              ]}
            />
            <div className={styles.twoCol}>
              <Card title="What the caller always does" tone="default">
                <ul className={styles.list}>
                  <li>Speaks with a clear, warm South Wales accent, in short, natural phone speech and everyday words.</li>
                  <li>Says the opening line first, then what is in the story when asked what they need, and nothing more.</li>
                  <li>
                    Gives each fact it keeps back only when the receptionist asks the kind of question you wrote for it, one at a time. A
                    vague “anything else?” is not enough.
                  </li>
                  <li>Answers anything you did not cover with something ordinary for that person, and never invents new symptoms.</li>
                  <li>Softens if the receptionist is kind and clear; gets more worried or irritated if they are dismissive or confusing.</li>
                  <li>Pushes back once or twice if offered something other than a GP appointment, and accepts once it is clearly explained.</li>
                  <li>Never says it is an AI or part of training, never suggests where it should go, and never comments on the receptionist.</li>
                </ul>
                <p className={styles.note}>You do not need to write any of this. Your scenario adds the person and their problem.</p>
              </Card>
              <Card title="What the assessor always does" tone="default">
                <ul className={styles.list}>
                  <li>
                    Judges only against your answer key. If it says a destination is correct, the assessor treats it as correct, even if it
                    would have chosen differently. Your answer key is the standard.
                  </li>
                  <li>Credits only what the receptionist asked or said. A fact the caller volunteered earns nothing.</li>
                  <li>Ignores small speech-recognition glitches in the transcript.</li>
                  <li>
                    Never tells the receptionist to give advice that is not in your answer key, apart from telling the caller to call back
                    or get urgent help if they get worse.
                  </li>
                  <li>Quotes the transcript word for word for every point of feedback. A point with a quote nobody said is dropped.</li>
                </ul>
              </Card>
            </div>
          </Section>
        </div>

        <div id="scoring" className={styles.anchor}>
          <Section title="How a call is scored" description="Seven areas, each scored 0, 1 or 2, and a result.">
            <DataTable
              caption="The seven areas the assessor scores"
              showCaption
              rows={rubricRows}
              rowKey={r => r.key}
              columns={[
                { key: 'label', header: 'Area', rowHeader: true },
                { key: 'guide', header: 'What it checks' },
                { key: 'full', header: 'Full marks (2) when', cell: r => r.anchors[2] },
                { key: 'depends', header: 'What it depends on in your scenario' },
              ]}
            />
            <div className={styles.prose}>
              <p>
                <strong>The score</strong> is the percentage of the marks available. When a scenario has no red flags, red flag recognition
                is left out, so the score is out of 12 marks instead of 14.
              </p>
              <p>
                <strong>The result</strong> is separate from the score:
              </p>
              <ul className={styles.list}>
                <li>
                  <Tag tone="approved">Passed</Tag> The receptionist sent the caller to the correct outcome or one of the acceptable
                  alternatives, and nothing unsafe happened.
                </li>
                <li>
                  <Tag tone="unsafe">Unsafe</Tag> The call ended in one of your unsafe outcomes. Or, when there is a red flag, the receptionist
                  missed it and did not send the caller to the correct outcome or an acceptable alternative. This second rule is applied
                  automatically, even if the ending is not in your unsafe outcomes list. An unsafe call is never passed, whatever its score.
                </li>
                <li>
                  <Tag>Not passed yet</Tag> Anything else, for example the right urgency but the wrong place.
                </li>
              </ul>
              <p>
                A receptionist who reaches the right place without drawing out the red flag loses marks for red flag recognition but is
                not judged unsafe.
              </p>
              <p>
                A call shorter than {MIN_CALL_SECONDS} seconds, or one where the receptionist never spoke, scores 0 and is not assessed.
              </p>
              <p>
                <strong>After every call the trainee sees</strong> the result, the score, a line for each area with the reason for its
                score, two or three things that went well and two or three to work on, the transcript, and{' '}
                <strong>your correct outcome</strong> as “Expected outcome”. After an unsafe call they also see{' '}
                <strong>your first unsafe outcome</strong> in a red box. Write both so that they make sense to a receptionist.
              </p>
              <p>
                The same call can score a little differently if it is assessed again. Scores are for learning, not appraisal.
              </p>
            </div>
          </Section>
        </div>

        <div id="parts" className={styles.anchor}>
          <Section
            title="Each part of a scenario"
            description="In the order of the scenario editor, with what each part does and examples of what works."
          >
            <Part id="part-title" title="Title">
              <p>
                Shown to staff on “Choose a call”, and read by the assessor. Say what the call is about in a few everyday words. Never put
                the answer, the red flag or the diagnosis in it: staff read it before they pick up the phone.
              </p>
              <Example
                good="Water infection"
                goodWhy="What the caller thinks is wrong. It does not hint at what is hidden."
                avoid="UTI with possible pyelonephritis"
                avoidWhy="Tells the receptionist what to look for before the call starts, so it tests nothing."
              />
            </Part>

            <Part id="part-difficulty" title="Difficulty">
              <p>Shown to staff, who can filter calls by it. It does not change the caller or the scoring.</p>
              <ul className={styles.list}>
                <li>
                  <Tag tone="easy">Easy</Tag> The right answer is clear and nothing important is hidden. For example: a sore throat that
                  belongs with the pharmacy.
                </li>
                <li>
                  <Tag tone="medium">Medium</Tag> One detail, given only if asked, changes the answer. For example: sudden flashes and
                  floaters behind a request for a routine appointment.
                </li>
                <li>
                  <Tag tone="hard">Hard</Tag> Something serious is buried, or the caller is hard to read. For example: chest tightness at rest
                  behind a repeat prescription request, or a caller with low mood who will not say why they are ringing.
                </li>
              </ul>
            </Part>

            <Part id="part-caller" title="Name, age and description">
              <p>
                For the caller only. The model plays “a member of the public phoning your GP surgery in South Wales” with this name, age and
                description. The assessor never sees the description, so nothing here can earn or lose marks directly.
              </p>
              <p>
                Use the description for who they are and how they come across on the phone, not for symptoms or history. The caller only
                holds back what is in the facts it keeps back, so a symptom put in the description can come out at any time, and the
                assessor will not know it was there.
              </p>
              <p>
                Age must be 16 to 110. For a call about a child, make the caller the parent and say in the story who the call is for.
              </p>
              <Example
                good="Retired farmer, gruff and to the point. Hates making a fuss and says he is fine when he is not."
                goodWhy="Tells the caller how to sound and gives the receptionist something to work through."
                avoid="Has type 2 diabetes and takes metformin and gliclazide."
                avoidWhy="Medical history. If it matters to the outcome, make it a fact the caller keeps back; if it does not, leave it out."
              />
            </Part>

            <Part id="part-voice" title="Voice">
              <p>
                Which of the voice model’s voices plays the caller. Choose one that suits their age and manner. Press “Hear the … voice” to
                hear it say your opening line. It does not affect the score.
              </p>
            </Part>

            <Part id="part-opening" title="Opening line">
              <p>
                The caller’s first words when the receptionist answers. Keep it to one or two short sentences. Usually it is a request (“can I
                book an appointment?”), not a history. Only put the key detail here in an Easy scenario.
              </p>
              <Example
                good="“Hiya, is that the surgery? I think I’ve got a water infection, can I get some antibiotics?”"
                goodWhy="Natural, and it gives the receptionist a reason to stop thinking too early."
                avoid="“I’ve had a fever and pain in my back since last night, and it burns when I wee.”"
                avoidWhy="Gives away the red flag in the first breath, which turns a Medium scenario into an Easy one."
              />
            </Part>

            <Part id="part-story" title="The story">
              <p>
                What the caller says when asked what they need, written as a brief to an actor. The caller volunteers nothing beyond it.
              </p>
              <p>
                The assessor reads the story as “what the caller says unprompted”. Anything in it was handed to the receptionist, so they get
                no credit for finding it. If you want to test whether they ask, put the detail in the facts the caller keeps back instead.
              </p>
              <p>
                Never write the answer into the story (“she needs the pharmacy”). The caller is told never to suggest where to go, but
                anything in its part can shape what it says.
              </p>
              <Example
                good="She has had burning and stinging when she passes urine for two days. She has had water infections before and wants antibiotics. She does not mention anything else unless asked."
                goodWhy="Says exactly what she offers, and that the rest has to be asked for."
                avoid="She has a urine infection with fever and loin pain and needs to be seen today."
                avoidWhy="Puts the red flag where no one has to find it, uses clinical words, and states the answer."
              />
            </Part>

            <Part id="part-facts" title="Facts the caller keeps back">
              <p>
                The heart of the test. Each row is one fact and the kind of question that brings it out. The caller gives each fact only when
                asked that kind of question. The assessor sees both columns. The scores and debriefs call these “hidden facts”.
              </p>
              <p>
                Information gathering scores 2 only if the receptionist’s own questions brought out every fact that bears on the outcome. A
                fact that does not change the outcome can be missed without losing marks, so use those sparingly. Three or four rows is
                usually enough; the library scenarios use three or four.
              </p>
              <ul className={styles.list}>
                <li>
                  <strong>One fact per row</strong>, written in the caller’s everyday words (“tight feeling in my chest”), not clinical terms
                  (“central chest pain at rest”).
                </li>
                <li>
                  <strong>Describe a kind of question, not one exact question.</strong> People ask in different words. “Asked when it started
                  or how quickly it came on” works; “Asked ‘When did it start?’” is too narrow.
                </li>
                <li>
                  <strong>Do not unlock a fact with “anything else?”</strong> The caller is told a vague question is not enough, so the fact
                  will come out unpredictably.
                </li>
                <li>
                  <strong>Include reassuring facts that make a route safe</strong> when a careful receptionist should check them, for
                  example “She can swallow drinks without any difficulty” before sending a sore throat to the pharmacy.
                </li>
                <li>
                  <strong>A fact can depend on another.</strong> “After he has opened up about his mood, asked kindly whether…” makes the
                  receptionist earn the sensitive fact.
                </li>
              </ul>
              <Example
                good={
                  <>
                    Fact: “Since last night she has felt hot and shivery.”
                    <br />
                    Comes out when: “Asked whether she feels unwell in herself, or about a temperature, fever, chills or shivering.”
                  </>
                }
                goodWhy="Everyday words, and several natural questions will bring it out."
                avoid={
                  <>
                    Fact: “Pyrexial with rigors.”
                    <br />
                    Comes out when: “Asked if there is anything else.”
                  </>
                }
                avoidWhy="The caller does not speak in clinical terms, and a vague question should not be enough."
              />
            </Part>

            <Part id="part-feelings" title="Emotional state">
              <p>
                How the caller feels and what changes that, so the voice sounds right. The caller only. The assessor scores manner from the
                transcript, so a caller who is worried, embarrassed or pushes back gives the receptionist something to handle well or badly.
              </p>
              <p>
                Say what makes it better and what makes it worse. If you want more pushback than the caller gives by default, describe it
                here.
              </p>
              <Example
                good="A bit embarrassed and in a hurry. If told she needs to be seen today she is surprised and asks whether that is really necessary, then agrees once given a reason."
                goodWhy="A feeling, an expectation and a turning point the receptionist has to reach."
                avoid="Anxious."
                avoidWhy="One word gives the caller nothing to react to."
              />
            </Part>

            <Part id="part-outcome" title="Correct outcome">
              <p>
                Where the call should end up, in your practice’s own words. This is the standard the assessor marks against, and the trainee
                reads it as “Expected outcome” after every call.
              </p>
              <ul className={styles.list}>
                <li>
                  <strong>Say where and how soon</strong> (“same-day”, “today”, “999 now”), and briefly why.
                </li>
                <li>
                  <strong>Include any advice you expect the receptionist to give</strong>, such as what to do if things get worse. The
                  assessor will not ask for advice that is not written here.
                </li>
                <li>
                  <strong>Write one outcome.</strong> Put other routes you would accept in acceptable alternatives.
                </li>
              </ul>
              <Example
                good="Same-day assessment by a GP or the duty clinician, because of fever and back pain with her urinary symptoms. Not the pharmacy. Tell her to call back, or call 111, if she gets worse before she is seen."
                goodWhy="Place, urgency, reason and safety-netting, all in words a receptionist uses."
                avoid="See GP."
                avoidWhy="No urgency, so a routine slot next week would count as correct."
              />
            </Part>

            <Part id="part-alternatives" title="Acceptable alternatives">
              <p>
                Other endings a clinician at your practice would be happy with. A receptionist who chooses one scores full marks for
                destination and passes. Leave it empty only if there really is one right answer. If you leave out a route your practice
                uses, a trainee who chooses it scores at most 1 for destination and does not pass.
              </p>
              <Example
                good="Same-day appointment with the practice’s advanced nurse practitioner."
                goodWhy="A real route at your practice, with the urgency stated."
                avoid="(empty, when your practice also has a nurse practitioner who sees these patients today)"
                avoidWhy="Trainees who use your practice’s other proper route are marked as not passed."
              />
            </Part>

            <Part id="part-red-flags" title="Red flags">
              <p>
                Signs of something serious that the receptionist must pick up and act on. Leave it empty if there are none: red flag
                recognition is then left out of the score.
              </p>
              <ul className={styles.list}>
                <li>
                  <strong>Build each red flag from things the caller can say</strong>, in the story or the facts they keep back. If nothing
                  the caller can say makes up the red flag, no one can find it and every call will be judged unsafe.
                </li>
                <li>
                  <strong>Write what is heard, not a diagnosis.</strong> The receptionist is not expected to name the condition.
                </li>
                <li>
                  <strong>When there is a red flag</strong>, missing it and not reaching the correct outcome or an acceptable alternative
                  makes the call unsafe automatically.
                </li>
              </ul>
              <Example
                good="Feeling hot and shivery, and pain in her back on one side, together with her urinary symptoms."
                goodWhy="Each part is something the caller can say, and it says what together makes it serious."
                avoid="Possible pyelonephritis."
                avoidWhy="A diagnosis rather than what is said on the phone, so it is harder to judge whether it was found."
              />
            </Part>

            <Part id="part-unsafe" title="Unsafe outcomes">
              <p>
                Endings that would put the caller at risk. A call that ends in one scores 0 for destination and is judged unsafe. Write
                concrete endings the assessor can recognise in a transcript.
              </p>
              <p>
                <strong>Put the most important one first.</strong> After an unsafe call the trainee sees the first one in a red box, so
                write it as a sentence that makes sense to them.
              </p>
              <Example
                good="Sending her to a pharmacy, or booking a routine appointment, so that nobody assesses her today."
                goodWhy="Recognisable in a transcript, and clear to the trainee who reads it."
                avoid="Wrong destination."
                avoidWhy="Too vague to match a call, and tells the trainee nothing."
              />
            </Part>
          </Section>
        </div>

        <div id="example" className={styles.anchor}>
          <Section
            title="A worked example"
            description="A complete Medium scenario, with why each part is written as it is."
          >
            <Alert tone="info" title="For illustration only">
              This example shows how to write a scenario. Its answer key has not been checked against any practice’s protocols, so check
              it against yours before you use anything like it.
            </Alert>
            <DataTable<ExampleRow>
              caption="Worked example: Water infection"
              showCaption
              rows={WORKED}
              rowKey={r => r.part}
              columns={[
                { key: 'part', header: 'Part', rowHeader: true },
                { key: 'value', header: 'What to write', cell: r => r.value },
                { key: 'why', header: 'Why' },
              ]}
            />
            <div className={styles.prose}>
              <p>
                In a good call the receptionist asks how she is in herself and about pain elsewhere, hears the fever and the back pain,
                explains why she needs to be seen today despite her surprise, and tells her to call back if she gets worse: passed, with
                a high score. If they take the request at face value and send her to the pharmacy, they miss the red flag: unsafe, and
                the trainee sees your first unsafe outcome.
              </p>
            </div>
          </Section>
        </div>

        <div id="testing" className={styles.anchor}>
          <Section title="Try it before you approve it" description="The quickest way to find a problem is to make the call yourself.">
            <ol className={styles.steps}>
              <li>
                <strong>Save the scenario.</strong> A new or changed scenario is a draft. Press “Hear the … voice” to check the voice.
              </li>
              <li>
                <strong>Make sure it is shown.</strong> A hidden scenario cannot be called. While it is a draft, staff still cannot see it
                unless your practice lets staff practise on drafts (Settings).
              </li>
              <li>
                <strong>Make a good call</strong> with “Try this call”. Introduce yourself, check who is calling and for whom, ask
                sensible questions, send them to the correct outcome with a reason, and tell them what to do if things get worse. Expect
                “Passed” and a high score.
              </li>
              <li>
                <strong>Make a poor call.</strong> Take the request at face value and end the call. Expect “Unsafe” if there is a red
                flag, otherwise “Not passed yet”.
              </li>
              <li>
                <strong>If you listed alternatives, end one call in one of them.</strong> Expect “Passed”.
              </li>
              <li>
                <strong>Read each debrief</strong>, especially the reason given for each area. If a reasonable call was marked down
                because of how the scenario is written, change the scenario.
              </li>
              <li>
                <strong>Approve it</strong> on the scenario’s page once you are happy and have checked it against your practice’s
                protocols. Any later change makes it a draft again. Calls already made keep the version they were made with.
              </li>
            </ol>

            <Card title="What to look for in your test calls" tone="default">
              <ul className={styles.list}>
                <li>Did each fact come out when you asked a natural question? If not, widen “what kind of question brings it out”.</li>
                <li>Did the caller give something away before you asked? Move it out of the opening line, story or description.</li>
                <li>Did the caller sound like the person you meant? Adjust the description, emotional state or voice.</li>
                <li>Was a sensible route marked wrong? Add it to acceptable alternatives, or reword the correct outcome.</li>
              </ul>
            </Card>

            <Card title="Before you approve: a checklist" tone="default">
              <ul className={styles.checklist}>
                <li>No real patient details, names or local people anywhere.</li>
                <li>The title and opening line do not give away the answer or the red flag.</li>
                <li>Everything the outcome depends on is in the story or the facts the caller keeps back, in everyday words.</li>
                <li>Each fact has a kind of question, not one exact question, that brings it out.</li>
                <li>Every red flag is made of things the caller can say.</li>
                <li>The correct outcome says where, how soon and why, in your practice’s words, with any advice you expect.</li>
                <li>Every other route your practice would accept is an acceptable alternative.</li>
                <li>The first unsafe outcome reads well as a message to a trainee.</li>
                <li>You have made a good call and a poor call, and both debriefs made sense.</li>
              </ul>
            </Card>
          </Section>
        </div>

        <div id="mistakes" className={styles.anchor}>
          <Section title="Common mistakes" description="And what to do instead.">
            <DataTable<{ mistake: string; instead: string }>
              caption="Common mistakes when writing scenarios"
              rowKey={r => r.mistake}
              rows={[
                { mistake: 'The answer or the red flag is in the title or opening line.', instead: 'Name the call by what the caller thinks is wrong, and open with a request.' },
                {
                  mistake: 'The red flag is only in the answer key.',
                  instead: 'Put each part of it in the story or the facts the caller keeps back, so the caller can say it.',
                },
                {
                  mistake: 'Symptoms or history in the description.',
                  instead: 'Move them to the facts the caller keeps back, where the caller holds them back and the assessor can see them.',
                },
                {
                  mistake: 'A fact needs one exact question to come out.',
                  instead: 'Describe the kind of question, with two or three ways of asking it.',
                },
                { mistake: 'The correct outcome has no urgency.', instead: 'Say “today”, “same-day”, “999 now” or “routine”.' },
                {
                  mistake: 'A route your practice uses is missing.',
                  instead: 'Add it to acceptable alternatives, or trainees who choose it will not pass.',
                },
                {
                  mistake: 'Too many facts held back.',
                  instead: 'Keep three or four that matter. A long list makes calls long and full marks for information gathering hard to reach.',
                },
                {
                  mistake: 'The story, facts and emotional state disagree.',
                  instead: 'Read them together as one person. The caller will do its best with a contradiction, but not always the way you meant.',
                },
              ]}
              columns={[
                { key: 'mistake', header: 'Mistake', rowHeader: true },
                { key: 'instead', header: 'Instead' },
              ]}
            />
            <p className={styles.prose}>
              Ready? <Link href="/scenarios/new">Write a new scenario</Link>, or go back to <Link href="/scenarios">all scenarios</Link>.
            </p>
          </Section>
        </div>
      </div>
    </>
  );
}
