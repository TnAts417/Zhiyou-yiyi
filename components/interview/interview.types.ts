export type WitnessId = 'A' | 'B' | 'C' | 'D';

export type Witness = {
  id: WitnessId;
  name: string;
  identity: string;
  experience: string;
  quote: string;
  description: string;
  keywords: string[];
  photo: string;
  photoAlt: string;
  welcome: string;
  questions: string[];
  answers: string[];
};

export type InterviewMessage = {
  id: string;
  role: 'witness' | 'player';
  text: string;
  question?: string;
  isWelcome?: boolean;
};
