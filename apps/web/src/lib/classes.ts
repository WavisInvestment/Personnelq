import type { ClassKey } from '@/components/class-emblem';

/**
 * The eight personality classes as the public site shows them. The class a person actually gets, with its full
 * description and who it pairs with, always comes from the server; this list only fills the landing page.
 */
export const CLASS_LIST: { key: ClassKey; name: string; tagline: string; summary: string }[] = [
  { key: 'CL-01', name: 'The Pathfinder', tagline: 'Curious, energetic, first through the door.', summary: 'Curious and adventurous, the Pathfinder embraces new ideas, explores possibilities and brings energy to fresh beginnings.' },
  { key: 'CL-02', name: 'The Architect', tagline: 'Plans the system, then builds it well.', summary: 'Thoughtful and methodical, the Architect brings structure to ideas, turns complexity into clarity and builds with purpose.' },
  { key: 'CL-03', name: 'The Anchor', tagline: 'Steady hands, warm heart, a team’s centre.', summary: 'Dependable and considerate, the Anchor creates stability, builds trust and helps others feel supported.' },
  { key: 'CL-04', name: 'The Spark', tagline: 'Lights up a room and a project.', summary: 'Imaginative and expressive, the Spark brings energy to ideas, inspires participation and welcomes creative possibilities.' },
  { key: 'CL-05', name: 'The Steward', tagline: 'Looks after people and the way things are done.', summary: 'Responsible and attentive, the Steward cares for people, values consistency and ensures important details are not overlooked.' },
  { key: 'CL-06', name: 'The Observer', tagline: 'Sees what others miss.', summary: 'Perceptive and reflective, the Observer notices details, recognises patterns and brings thoughtful perspective to situations.' },
  { key: 'CL-07', name: 'The Catalyst', tagline: 'Drives results and gets things moving.', summary: 'Purposeful and driven, the Catalyst turns ideas into action, encourages decisions and keeps progress moving.' },
  { key: 'CL-08', name: 'The Empath', tagline: 'Reads the room and cares how it feels.', summary: 'Understanding and perceptive, the Empath values genuine connection and is attentive to the feelings and experiences of others.' },
];
