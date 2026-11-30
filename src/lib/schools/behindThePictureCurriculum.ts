import type { OfficialContentDescription } from "@/lib/schools/foundationCurriculum";
import type { OfficialLink } from "@/lib/schools/classroomPack";
import type { BehindThePictureSessionId } from "@/lib/schools/behindThePicturePack";

/**
 * Official Australian Curriculum v9 wording for the Behind the Picture pack.
 *
 * Every code and every wording string below was copied, unchanged, from the
 * official ACARA "curriculum content F–6" Word documents listed in
 * {@link BEHIND_THE_PICTURE_CURRICULUM_SOURCES}. They were downloaded and read
 * on 29 November 2026, Australia/Melbourne (HTTP 200). No code or wording has
 * been added from memory. HASS is deliberately not mapped: no HASS content
 * description was verified as a close enough fit for these lessons.
 */

export const BEHIND_THE_PICTURE_CHECKED_AT =
  "29 November 2026, Australia/Melbourne";

const ACARA_DOWNLOADS =
  "https://www.australiancurriculum.edu.au/content/dam/en/curriculum/ac-version-9/downloads";

export const BEHIND_THE_PICTURE_CURRICULUM_SOURCES: readonly OfficialLink[] = [
  {
    title: "Digital Technologies curriculum content F–6 (Australian Curriculum v9)",
    href: `${ACARA_DOWNLOADS}/technologies/digital-technologies/technologies-digital-technologies-curriculum-content-f-6-v9.docx`,
    note: `Official ACARA document. Source of every AC9TDI code in this pack. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "English curriculum content F–6 (Australian Curriculum v9)",
    href: `${ACARA_DOWNLOADS}/english/english-curriculum-content-f-6-v9.docx`,
    note: `Official ACARA document. Source of every AC9E code in this pack. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Health and Physical Education curriculum content F–6 (Australian Curriculum v9)",
    href: `${ACARA_DOWNLOADS}/health-and-physical-education/health-and-physical-education-curriculum-content-f-6-v9.docx`,
    note: `Official ACARA document. Source of every AC9HP code in this pack. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Mathematics curriculum content F–6 (Australian Curriculum v9)",
    href: `${ACARA_DOWNLOADS}/mathematics/mathematics-curriculum-content-f-6-v9.docx`,
    note: `Official ACARA document. Source of every AC9M code in this pack. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
];

export const OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS = {
  AC9TDI4K03: { code: "AC9TDI4K03", wording: "recognise different types of data and explore how the same data can be represented differently depending on the purpose" },
  AC9TDI6K03: { code: "AC9TDI6K03", wording: "explain how digital systems represent all data using numbers" },
  AC9TDI4P02: { code: "AC9TDI4P02", wording: "follow and describe algorithms involving sequencing, comparison operators (branching) and iteration" },
  AC9TDI6P02: { code: "AC9TDI6P02", wording: "design algorithms involving multiple alternatives (branching) and iteration" },
  AC9TDI4P06: { code: "AC9TDI4P06", wording: "use the core features of common digital tools to create, locate and communicate content, following agreed conventions" },
  AC9TDI4P07: { code: "AC9TDI4P07", wording: "use the core features of common digital tools to share content, plan tasks, and collaborate, following agreed behaviours, supported by trusted adults" },
  AC9TDI6P07: { code: "AC9TDI6P07", wording: "select and use appropriate digital tools effectively to create, locate and communicate content, applying common conventions" },
  AC9TDI6P08: { code: "AC9TDI6P08", wording: "select and use appropriate digital tools effectively to share content online, plan tasks and collaborate on projects, demonstrating agreed behaviours" },
  AC9TDI6P10: { code: "AC9TDI6P10", wording: "explain the creation and permanence of their digital footprint and consider privacy when collecting user data" },
  AC9E3LA09: { code: "AC9E3LA09", wording: "identify how images extend the meaning of a text" },
  AC9E4LA10: { code: "AC9E4LA10", wording: "explore the effect of choices when framing an image, placement of elements in the image and salience on composition of still and moving images in texts" },
  AC9E5LA07: { code: "AC9E5LA07", wording: "explain how the sequence of images in print, digital and film texts has an effect on meaning" },
  AC9E6LA07: { code: "AC9E6LA07", wording: "identify and explain how images, figures, tables, diagrams, maps and graphs contribute to meaning" },
  AC9E4LY03: { code: "AC9E4LY03", wording: "identify the characteristic features used in imaginative, informative and persuasive texts to meet the purpose of the text" },
  AC9E5LY03: { code: "AC9E5LY03", wording: "explain characteristic features used in imaginative, informative and persuasive texts to meet the purpose of the text" },
  AC9HP4P07: { code: "AC9HP4P07", wording: "rehearse and refine strategies for seeking, giving and denying permission respectfully and describe situations when permission is required" },
  AC9HP6P07: { code: "AC9HP6P07", wording: "describe strategies for seeking, giving or denying consent and rehearse how to communicate their intentions effectively and respectfully" },
  AC9HP4P08: { code: "AC9HP4P08", wording: "describe and apply protective behaviours and help-seeking strategies in a range of online and offline situations" },
  AC9HP6P08: { code: "AC9HP6P08", wording: "analyse and rehearse protective behaviours and help-seeking strategies that can be used in a range of online and offline situations" },
  AC9HP6P04: { code: "AC9HP6P04", wording: "describe and demonstrate how respect and empathy can be expressed to positively influence relationships" },
  AC9M4N09: { code: "AC9M4N09", wording: "follow and create algorithms involving a sequence of steps and decisions that use addition or multiplication to generate sets of numbers; identify and describe any emerging patterns" },
  AC9M6A01: { code: "AC9M6A01", wording: "recognise and use rules that generate visually growing patterns and number patterns involving rational numbers" },
  AC9M4SP03: { code: "AC9M4SP03", wording: "recognise line and rotational symmetry of shapes and create symmetrical patterns and pictures, using dynamic geometric software where appropriate" },
} as const satisfies Record<string, OfficialContentDescription>;

export type BehindThePictureCode =
  keyof typeof OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS;

export const BEHIND_THE_PICTURE_CODES = Object.keys(
  OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS,
) as BehindThePictureCode[];

export const BEHIND_THE_PICTURE_SESSION_CODES: Record<
  BehindThePictureSessionId,
  readonly BehindThePictureCode[]
> = {
  "what-is-in-a-picture": [
    "AC9TDI4K03",
    "AC9TDI6K03",
    "AC9TDI6P10",
    "AC9M4SP03",
  ],
  "ask-before-you-share": [
    "AC9HP4P07",
    "AC9HP6P07",
    "AC9HP4P08",
    "AC9HP6P08",
    "AC9TDI4P07",
    "AC9TDI6P08",
  ],
  "same-picture-new-story": [
    "AC9E3LA09",
    "AC9E4LA10",
    "AC9E5LA07",
    "AC9E6LA07",
    "AC9E4LY03",
    "AC9E5LY03",
  ],
  "credit-and-remix": ["AC9TDI4P06", "AC9TDI6P07", "AC9HP4P07", "AC9HP6P04"],
  "patterns-in-motion": ["AC9TDI4P02", "AC9TDI6P02", "AC9M4N09", "AC9M6A01"],
};

const LEARNING_AREA_PREFIXES: readonly { prefix: string; area: string }[] = [
  { prefix: "AC9TDI", area: "Digital Technologies" },
  { prefix: "AC9E", area: "English" },
  { prefix: "AC9HP", area: "Health and Physical Education" },
  { prefix: "AC9M", area: "Mathematics" },
];

export function behindThePictureLearningAreas(
  codes: readonly string[],
): string[] {
  return LEARNING_AREA_PREFIXES.filter(({ prefix }) =>
    codes.some((code) => code.startsWith(prefix)),
  ).map(({ area }) => area);
}

export function behindThePictureCurriculumFor(
  id: BehindThePictureSessionId,
): OfficialContentDescription[] {
  return BEHIND_THE_PICTURE_SESSION_CODES[id].map(
    (code) => OFFICIAL_BEHIND_THE_PICTURE_DESCRIPTIONS[code],
  );
}

export const BEHIND_THE_PICTURE_ALIGNMENT_CAVEAT =
  "This is classroom alignment to Australian Curriculum v9 content descriptions, chosen by the MetaPet School team. It is not an official ACARA endorsement. Year 3–4 and Year 5–6 codes are both listed so you can pick the one for your class.";

/**
 * Official eSafety Commissioner and Smartcopying pages, each opened and read
 * on {@link BEHIND_THE_PICTURE_CHECKED_AT}. They are teacher background
 * links. They are not an endorsement of MetaPet School.
 */
export const BEHIND_THE_PICTURE_GUIDANCE_LINKS: readonly OfficialLink[] = [
  {
    title: "Best Practice Framework for Online Safety Education",
    href: "https://www.esafety.gov.au/educators/best-practice-framework",
    note: `eSafety Commissioner. The pack follows the framework fact sheet's practices 2.1 (strengths-based approaches), 3.4 (a balanced and positive approach, avoiding scare tactics), 3.5 (clear goals, regular assessment and feedback), 4.1 (digital citizenship and digital/media literacy), 4.2 (social and emotional learning for respectful online relationships) and 4.4 (help-seeking). Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Online boundaries and consent — classroom resource",
    href: "https://www.esafety.gov.au/educators/classroom-resources/online-boundaries-and-consent",
    note: `eSafety classroom resource for middle and upper primary about asking permission before taking or sharing a photo, and ways to say no. Background for Lesson 2. eSafety notes the resource is being updated. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Sharing photos and my personal information online (eSafety Kids)",
    href: "https://www.esafety.gov.au/kids/be-an-esafe-kid/sharing-my-personal-information-online",
    note: `eSafety page written for children. Its message, “Ask permission before you share!” and “If you are unsure, don’t share it!”, matches Lessons 1 and 2. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Consent for sharing photos and videos",
    href: "https://www.esafety.gov.au/young-people/consent-sharing-photos-videos",
    note: `eSafety page for young people. Teacher background on asking before sharing, and taking a photo down when asked. Written for an older audience, so use it to prepare rather than as a handout. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Deepfakes — position statement",
    href: "https://www.esafety.gov.au/industry/tech-trends-and-challenges/deepfakes",
    note: `eSafety industry position statement. Adult background for Lesson 3 only; not for students. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "Students and Copyright",
    href: "https://smartcopying.edu.au/students-and-copyright/",
    note: `Smartcopying, the official guide to copyright issues for Australian schools. Background for Lesson 4. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
  {
    title: "How to attribute Creative Commons licensed materials",
    href: "https://smartcopying.edu.au/how-to-attribute-creative-commons-licensed-materials/",
    note: `Smartcopying. Source of the TASL credit pattern (Title, Author, Source, Licence) that Lesson 4 simplifies for Years 3–6. Checked ${BEHIND_THE_PICTURE_CHECKED_AT} (HTTP 200).`,
  },
];
