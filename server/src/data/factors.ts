export const FACTOR_IDS = [
  'faceVisibility',
  'lighting',
  'composition',
  'expression',
  'background',
  'authenticity',
  'imageQuality',
  'pose',
] as const;

export type FactorId = (typeof FACTOR_IDS)[number];

export interface FactorDefinition {
  id: FactorId;
  label: string;
  shortLabel: string;
  weight: number;
  description: string;
}

/**
 * Single source of truth for the scoring model.
 * Weights must total 100. The scoring engine converts the weighted total to a rating out of 10.
 */
export const FACTORS: readonly FactorDefinition[] = [
  {
    id: 'faceVisibility',
    label: 'Face visibility & clarity',
    shortLabel: 'Face visibility',
    weight: 20,
    description: 'How clearly the face and its main features can be seen. Head coverings and glasses are not penalised by themselves.',
  },
  {
    id: 'lighting',
    label: 'Lighting & exposure',
    shortLabel: 'Lighting',
    weight: 15,
    description: 'Even, flattering light with detail kept in the face and without heavy shadows or blown-out areas.',
  },
  {
    id: 'composition',
    label: 'Composition & framing',
    shortLabel: 'Composition',
    weight: 15,
    description: 'Useful framing for a profile picture: the subject is easy to find, the crop is intentional and the aspect ratio fits the platform.',
  },
  {
    id: 'expression',
    label: 'Expression & engagement',
    shortLabel: 'Expression',
    weight: 15,
    description: 'Observable cues such as a natural smile, relaxed face and eye direction that make the photo feel engaging. Never attractiveness.',
  },
  {
    id: 'background',
    label: 'Background & distractions',
    shortLabel: 'Background',
    weight: 10,
    description: 'A background that supports the subject instead of competing with it.',
  },
  {
    id: 'authenticity',
    label: 'Natural presentation',
    shortLabel: 'Natural presentation',
    weight: 10,
    description: 'Whether the photo appears lightly edited and natural. Heavy filters create uncertainty; the tool never claims a photo is old or fake.',
  },
  {
    id: 'imageQuality',
    label: 'Image quality & resolution',
    shortLabel: 'Image quality',
    weight: 10,
    description: 'Sharpness, resolution, compression and visible artefacts.',
  },
  {
    id: 'pose',
    label: 'Pose & orientation',
    shortLabel: 'Pose',
    weight: 5,
    description: 'A comfortable, intentional posture and an orientation that suits the frame.',
  },
];

export const FACTOR_BY_ID: Record<FactorId, FactorDefinition> = Object.fromEntries(
  FACTORS.map((factor) => [factor.id, factor]),
) as Record<FactorId, FactorDefinition>;

export const TOTAL_WEIGHT = FACTORS.reduce((sum, factor) => sum + factor.weight, 0);

if (TOTAL_WEIGHT !== 100) {
  throw new Error(`Scoring weights must total 100. Current total: ${TOTAL_WEIGHT}`);
}
