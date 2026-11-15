export interface Candidate {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'applied' | 'screening' | 'interviewed' | 'hired' | 'rejected';
  createdAt: Date;
}
