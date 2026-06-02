import axios from 'axios';

const AI_BASE_URL = process.env.NEXT_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

const aiClient = axios.create({
  baseURL: AI_BASE_URL,
  timeout: 45000, // AI generations can take some time
  headers: {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  },
});

export type DifficultyType = 'easy' | 'medium' | 'hard' | 'exam-level';
export type LevelType = 'beginner' | 'intermediate' | 'advanced';

export interface MCQQuestion {
  id: number;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: string;
  explanation: string;
}

export interface MCQResponse {
  topic: string;
  difficulty: string;
  num_questions: number;
  questions: MCQQuestion[];
  is_fallback: boolean;
}

export interface ExplainResponse {
  topic: string;
  level: string;
  explanation: string;
  is_fallback: boolean;
}

export interface AskResponse {
  question: string;
  answer: string;
  sources: Array<{ id: string; topic: string; score: number; source: string }>;
  is_fallback: boolean;
}

export interface PatientResponse {
  session_id: string;
  patient_response: string;
  case_type: string;
  turn_count: number;
  is_fallback: boolean;
}

export interface RuleBasedOut {
  weighted_score: number;
  percentile: number;
  predicted_rank_min: number;
  predicted_rank_max: number;
  performance_band: string;
  weak_subjects: string[];
  strong_subjects: string[];
  subject_breakdown: Record<string, any>;
}

export interface AIInferenceOut {
  analysis: string;
  is_fallback: boolean;
}

export interface RankResponse {
  student_id: string;
  rule_based: RuleBasedOut;
  ai_inference: AIInferenceOut;
  combined_prediction: string;
  is_fallback: boolean;
}

export const aiService = {
  // POST /generate-mcq
  async generateMCQ(topic: string, numQuestions: number = 5, difficulty: DifficultyType = 'medium'): Promise<MCQResponse> {
    const { data } = await aiClient.post<MCQResponse>('/generate-mcq', {
      topic,
      num_questions: numQuestions,
      difficulty,
    });
    return data;
  },

  // POST /tutor/explain
  async explainTopic(topic: string, level: LevelType = 'intermediate', context: string = ''): Promise<ExplainResponse> {
    const { data } = await aiClient.post<ExplainResponse>('/tutor/explain', {
      topic,
      level,
      context,
    });
    return data;
  },

  // POST /tutor/ask (RAG)
  async askTutor(question: string, level: LevelType = 'intermediate', topK: number = 3): Promise<AskResponse> {
    const { data } = await aiClient.post<AskResponse>('/tutor/ask', {
      question,
      level,
      top_k: topK,
    });
    return data;
  },

  // POST /simulate-patient
  async simulatePatient(
    sessionId: string,
    userMessage: string,
    caseType: string = 'chest_pain',
    resetSession: boolean = false
  ): Promise<PatientResponse> {
    const { data } = await aiClient.post<PatientResponse>('/simulate-patient', {
      session_id: sessionId,
      user_message: userMessage,
      case_type: caseType,
      reset_session: resetSession,
    });
    return data;
  },

  // GET /simulate-patient/cases
  async getPatientCases(): Promise<{ available_cases: string[]; descriptions: Record<string, string> }> {
    const { data } = await aiClient.get<{ available_cases: string[]; descriptions: Record<string, string> }>('/simulate-patient/cases');
    return data;
  },

  // POST /predict-rank
  async predictRank(
    studentId: string,
    scores: Record<string, number>,
    mockRank?: number,
    totalStudents: number = 50000,
    studyHoursPerDay: number = 8.0,
    monthsRemaining: number = 3.0,
    targetCollege: string = 'AIIMS Delhi'
  ): Promise<RankResponse> {
    const { data } = await aiClient.post<RankResponse>('/predict-rank', {
      student_id: studentId,
      scores,
      mock_rank: mockRank,
      total_students: totalStudents,
      study_hours_per_day: studyHoursPerDay,
      months_remaining: monthsRemaining,
      target_college: targetCollege,
    });
    return data;
  },

  // PDF Trigger downloads
  getMCQDownloadUrl(topic: string, numQuestions: number = 5, difficulty: DifficultyType = 'medium'): string {
    return `${AI_BASE_URL}/generate-mcq?download=pdf&topic=${encodeURIComponent(topic)}&num_questions=${numQuestions}&difficulty=${difficulty}`;
  },

  getExplainDownloadUrl(topic: string, level: LevelType = 'intermediate', context: string = ''): string {
    return `${AI_BASE_URL}/tutor/explain?download=pdf&topic=${encodeURIComponent(topic)}&level=${level}&context=${encodeURIComponent(context)}`;
  },

  getAskDownloadUrl(question: string, level: LevelType = 'intermediate', topK: number = 3): string {
    return `${AI_BASE_URL}/tutor/ask?download=pdf&question=${encodeURIComponent(question)}&level=${level}&top_k=${topK}`;
  },

  getRankDownloadUrl(studentId: string, scores: Record<string, number>): string {
    // Rank download takes a POST request or requires generating through query/session.
    // For direct PDF link, we can construct the backend call or run it through the frontend logic.
    // Note: The /predict-rank PDF endpoint requires the same payload. 
    // We will call the API to get PDF as blob and download it.
    return `${AI_BASE_URL}/predict-rank`;
  },

  async downloadRankPdf(
    studentId: string,
    scores: Record<string, number>,
    mockRank?: number,
    totalStudents: number = 50000,
    studyHoursPerDay: number = 8.0,
    monthsRemaining: number = 3.0,
    targetCollege: string = 'AIIMS Delhi'
  ): Promise<Blob> {
    const response = await aiClient.post('/predict-rank?download=pdf', {
      student_id: studentId,
      scores,
      mock_rank: mockRank,
      total_students: totalStudents,
      study_hours_per_day: studyHoursPerDay,
      months_remaining: monthsRemaining,
      target_college: targetCollege,
    }, {
      responseType: 'blob'
    });
    return response.data;
  }
};
