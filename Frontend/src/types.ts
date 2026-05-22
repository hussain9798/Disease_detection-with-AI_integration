export interface UserPublic {
  name: string;
  email: string;
  _id: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export interface PredictionResult {
  id: string;
  model: string;
  predicted_label: string;
  confidence: number;
  severity: string;
  explanation: string;
  suggestions: string[];
  created_at: string;
  uploaded_file: string;
}

export interface PredictionHistoryItem {
  id: string;
  model: string;
  predicted_label: string;
  confidence: number;
  severity: string;
  created_at: string;
  uploaded_file: string;
}

export type ModelKey = "pneumonia" | "brain_tumor";
