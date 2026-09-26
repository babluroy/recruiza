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
