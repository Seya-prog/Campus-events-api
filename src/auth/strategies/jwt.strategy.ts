import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';

type JwtPayload = {
  sub: number;
  email: string;
  roles?: string[];
  role?: string;
};

function resolveJwtSecret(config: ConfigService): string {
  try {
    return config.getOrThrow<string>('JWT_ACCESS_SECRET');
  } catch {
    return config.getOrThrow<string>('JWT_SECRET');
  }
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: resolveJwtSecret(config),
      algorithms: ['HS256'],
    });
  }

  async validate(payload: JwtPayload) {
    const roles = payload.roles ?? (payload.role ? [payload.role] : []);
    return {
      id: payload.sub,
      email: payload.email,
      roles,
    };
  }
}
