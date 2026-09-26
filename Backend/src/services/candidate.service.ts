import { Candidate } from '../types';

// In-memory mock database
const candidates: Candidate[] = [
  {
    id: '1',
    name: 'Alice Johnson',
    email: 'alice@example.com',
    role: 'Full Stack Engineer',
    status: 'applied',
    createdAt: new Date(),
  },
  {
    id: '2',
    name: 'Bob Smith',
    email: 'bob@example.com',
    role: 'AI/ML Engineer',
    status: 'screening',
    createdAt: new Date(),
  },
];

export class CandidateService {
  public static async getAllCandidates(): Promise<Candidate[]> {
    return candidates;
  }

  public static async getCandidateById(id: string): Promise<Candidate | undefined> {
    return candidates.find((c) => c.id === id);
  }

  public static async createCandidate(
    candidateData: Omit<Candidate, 'id' | 'createdAt'>
  ): Promise<Candidate> {
    const newCandidate: Candidate = {
      ...candidateData,
      id: (candidates.length + 1).toString(),
      createdAt: new Date(),
    };
    candidates.push(newCandidate);
    return newCandidate;
  }
}
