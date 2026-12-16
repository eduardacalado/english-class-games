export type ProfileId = 'sthefanie' | 'kethelem' | 'wagner';
export const stationIds = ['trident', 'axe', 'sword'] as const;
export type StationId = typeof stationIds[number];

export type Scene = 'intro' | 'district' | 'profile' | 'mentor' | 'training-room' | StationId
  | 'ampert' | 'ampert-pause' | 'training-pause' | 'interview' | 'interview-complete' | 'sponsorship-intro' | 'sponsorship-quiz' | 'sponsorship-result'
  | 'arena-room' | 'arena-backpack' | 'arena-quiz' | 'arena-result' | 'arena-night' | 'arena-next-day' | 'arena-complete';
export type AmpertChoice = 'accept' | 'decline';
export type StoryAction = { station: StationId; action: 'open' | 'leave' }
  | { ampertChoice: AmpertChoice } | { interviewPosition: number };
export type StudentSession = {
  role: 'student';
  name: string;
  classroom: string;
  profileId: ProfileId;
  scene: Scene;
  combat: number;
  camouflage: number;
  completedStations: StationId[];
  availableStation: StationId;
  interview?: { position: number; question: string };
  ampertChoice?: AmpertChoice;
  sponsorship?: number;
  life?: number;
  backpack?: Backpack;
  nextDayOutcome?: NextDayOutcome;
};

export type Review = {
  id: number;
  name: string;
  station: StationId;
  answers: string[];
  submission: 'written' | 'oral';
  answerKey?: string[];
  materialPending?: boolean;
};
export type ReviewAction = 'written' | 'oral' | 'return' | 'reopen';

export type Session = { role: 'teacher' } | StudentSession;
export type Classroom = { id: number; name: string };
export type Submission = 'written' | 'oral';
export type StationState = { combat: number; camouflage: number; materialPending?: boolean } & (
  { status: 'encounter' } |
  { id: number; answers: string[]; status: 'editing' | 'waiting' | 'returned' | 'escaped' | 'approved' }
);
export type Status = 'encounter' | 'editing' | 'waiting' | 'returned' | 'escaped' | 'approved';
type Attempt = {
  id: number;
  status: Exclude<Status, 'encounter'>;
  answers: string[];
  submission: 'written' | 'oral' | null;
  approval: 'written' | 'oral' | '' | null;
  reopenedAt: number | null;
};
type Encounter = { station: StationId; available: boolean; status: Status; id?: number; history: Attempt[] };
export type Dashboard = {
  joinCode: string;
  arena: { enrolled: number; ready: number; inProgress: boolean; canStart: boolean };
  pending: Review[];
  participants: {
    id: number;
    name: string;
    code: string;
    district: number;
    scene: Scene;
    ampertChoice: AmpertChoice | null;
    attributes: number[];
    life?: number;
    encounters: Encounter[];
    reopenablePhase?: 'training' | 'interview' | 'sponsorship' | 'arena';
  }[];
};

export type StudentJourney = {
  scenes: Scene[];
  stationResult?: { status: Status; answers: string[] };
  interviewQuestions?: string[];
};

export type SponsorshipResult = { correct: number; bonus: number; score: number; sponsorship: number };
export type SponsorshipState = { result: SponsorshipResult } | {
  position: number;
  question: string;
  options: Record<string, string>;
  remainingMs: number;
};

export type BackpackId = 1 | 2 | 3;
export type Backpack = { id: BackpackId; name: string; items: string[] };
type ArenaRoom = {
  phase: 'room';
  serverNow: number;
  roundId: number | null;
  opensAt: number | null;
  reserved: BackpackId[];
  selected: BackpackId | null;
  backpack?: Backpack;
  life: number;
};
type ArenaInventory = {
  roundId: number;
  backpack: Backpack;
  slow: boolean;
  life: number;
};
export type ArenaState = ArenaRoom | (ArenaInventory & (
  { phase: 'backpack' } |
  { phase: 'quiz'; position: number; question: string; options: Record<string, string> } |
  { phase: 'result'; correct: number; escapedSafely: boolean; damage?: { backpack: number; escape: number } }
));

export type NightChoice = 'accept' | 'decline';
export type NightState = {
  roundId: number;
  scene: 'safe' | 'neutral' | 'minor' | 'major';
  life: number;
} & (
  { phase: 'transition' | 'decision' } |
  { phase: 'quiz'; position: number; question: string; options: Record<string, string>; previousCorrect?: boolean } |
  { phase: 'result'; choice: NightChoice; message: string; correct: number; lifeChange: number; sponsorshipGain: number }
);

export type NextDayOutcome = 'victory' | 'defeat';
type MuttId = 'squirrels' | 'pink-birds' | 'porcupine';
type RoundAnswer = 'pending' | 'correct' | 'incorrect' | 'timeout';
type BattleAttack = 'tribute' | 'mutt';
type BattleProgress = { round: number; progress: RoundAnswer[] };
type RevealedBattle = { mutt: MuttId; muttLife: number };

export type NextDayState = { roundId: number; life: number } & (
  { phase: 'intro' } |
  { phase: 'reveal'; remainingMs: number } |
  (RevealedBattle & (
    { phase: 'ready' } |
    (BattleProgress & (
      { phase: 'question'; position: number; question: string; options: Record<string, string>; remainingMs: number } |
      { phase: 'round-result'; attack: BattleAttack } |
      { phase: 'finished'; attack: BattleAttack; outcome: NextDayOutcome }
    ))
  ))
);
