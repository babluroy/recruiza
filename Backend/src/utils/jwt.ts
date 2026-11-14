import jwt, { SignOptions } from 'jsonwebtoken';
import { config } from '../config/env';
import { AuthTokenPayload } from '../types';

export const generateToken = (payload: AuthTokenPayload): string => {
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as jwt.Secret | any,
  };
  return jwt.sign(payload, config.jwtSecret, options);
};

export const verifyToken = (token: string): AuthTokenPayload => {
  return jwt.verify(token, config.jwtSecret) as AuthTokenPayload;
};

export interface InterviewFeedbackTokenPayload {
  purpose: 'interview_feedback';
  interviewId: number;
  interviewerId: number;
  interviewerEmail: string;
}

export const generateInterviewFeedbackToken = (params: {
  interviewId: number;
  interviewerId: number;
  interviewerEmail: string;
}): string => {
  const payload: InterviewFeedbackTokenPayload = {
    purpose: 'interview_feedback',
    interviewId: params.interviewId,
    interviewerId: params.interviewerId,
    interviewerEmail: params.interviewerEmail.toLowerCase(),
  };
  return jwt.sign(payload, config.jwtSecret, { expiresIn: '14d' });
};

export const verifyInterviewFeedbackToken = (
  token: string
): InterviewFeedbackTokenPayload => {
  const decoded = jwt.verify(token, config.jwtSecret) as InterviewFeedbackTokenPayload;
  if (decoded?.purpose !== 'interview_feedback') {
    throw new Error('Invalid feedback token purpose');
  }
  return decoded;
};
